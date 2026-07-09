const { Interest, Listing, User, CompatibilityScore, TenantProfile } = require('../models');
const { sendHighMatchNotification, sendInterestResponseNotification } = require('../services/emailService');
const { computeScoreForPair } = require('../services/scoringService');

/**
 * POST /api/interests — Tenant sends interest on a listing
 */
const sendInterest = async (req, res) => {
  try {
    const { listing_id } = req.body;
    const tenant_id = req.user.id;

    // Check listing exists and is not filled
    const listing = await Listing.findByPk(listing_id, {
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
    });
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.is_filled) {
      return res.status(400).json({ error: 'This listing is already filled.' });
    }
    if (listing.owner_id === tenant_id) {
      return res.status(400).json({ error: 'Cannot express interest in your own listing.' });
    }

    // Check for existing interest
    const existing = await Interest.findOne({
      where: { tenant_id, listing_id },
    });
    if (existing) {
      return res.status(400).json({ error: 'You have already expressed interest in this listing.' });
    }

    // Create interest
    const interest = await Interest.create({ tenant_id, listing_id });

    // Ensure compatibility score exists
    let scoreRecord = await CompatibilityScore.findOne({
      where: { tenant_id, listing_id },
    });
    if (!scoreRecord) {
      scoreRecord = await computeScoreForPair(tenant_id, listing_id);
    }

    // If score > 80, send email to owner
    if (scoreRecord && scoreRecord.score > 80) {
      sendHighMatchNotification(
        listing.owner.email,
        listing.owner.id,
        req.user.name,
        scoreRecord.score,
        listing.title
      ).catch((err) => console.error('Email notification error:', err));
    }

    res.status(201).json({ message: 'Interest sent.', interest });
  } catch (err) {
    console.error('Send interest error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * PATCH /api/interests/:id — Owner accepts or declines
 */
const respondToInterest = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['accepted', 'declined'].includes(status)) {
      return res.status(400).json({ error: 'Status must be accepted or declined.' });
    }

    const interest = await Interest.findByPk(req.params.id, {
      include: [
        {
          model: Listing,
          as: 'listing',
          include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
        },
        { model: User, as: 'tenant', attributes: ['id', 'name', 'email'] },
      ],
    });

    if (!interest) {
      return res.status(404).json({ error: 'Interest not found.' });
    }

    // Verify the current user owns the listing
    if (interest.listing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to respond to this interest.' });
    }

    if (interest.status !== 'pending') {
      return res.status(400).json({ error: `Interest has already been ${interest.status}.` });
    }

    interest.status = status;
    await interest.save();

    // Send email notification to tenant
    sendInterestResponseNotification(
      interest.tenant.email,
      interest.tenant.id,
      status,
      interest.listing.title,
      req.user.name
    ).catch((err) => console.error('Email notification error:', err));

    res.json({ message: `Interest ${status}.`, interest });
  } catch (err) {
    console.error('Respond interest error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/interests — Role-based: owners see incoming, tenants see sent
 */
const getInterests = async (req, res) => {
  try {
    if (req.user.role === 'owner') {
      // Get all interests for the owner's listings
      const interests = await Interest.findAll({
        include: [
          {
            model: Listing,
            as: 'listing',
            where: { owner_id: req.user.id },
            attributes: ['id', 'title', 'location', 'rent'],
          },
          {
            model: User,
            as: 'tenant',
            attributes: ['id', 'name', 'email'],
            include: [{ model: TenantProfile, as: 'tenantProfile' }],
          },
        ],
        order: [['created_at', 'DESC']],
      });

      // Attach compatibility scores
      const interestsWithScores = await Promise.all(
        interests.map(async (interest) => {
          const score = await CompatibilityScore.findOne({
            where: {
              tenant_id: interest.tenant_id,
              listing_id: interest.listing_id,
            },
          });
          return {
            ...interest.toJSON(),
            compatibility: score
              ? { score: score.score, explanation: score.explanation, is_fallback: score.is_fallback }
              : null,
          };
        })
      );

      return res.json({ interests: interestsWithScores });
    }

    // Tenant: get sent interests
    const interests = await Interest.findAll({
      where: { tenant_id: req.user.id },
      include: [
        {
          model: Listing,
          as: 'listing',
          include: [{ model: User, as: 'owner', attributes: ['id', 'name'] }],
        },
      ],
      order: [['created_at', 'DESC']],
    });

    res.json({ interests });
  } catch (err) {
    console.error('Get interests error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { sendInterest, respondToInterest, getInterests };
