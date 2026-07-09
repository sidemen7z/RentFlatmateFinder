const { Op } = require('sequelize');
const { Listing, User, CompatibilityScore, TenantProfile } = require('../models');
const { computeAllScoresForTenant, recomputeForListing } = require('../services/scoringService');

/**
 * POST /api/listings — Owner creates a listing
 */
const createListing = async (req, res) => {
  try {
    const { title, location, rent, available_from, room_type, furnishing_status, description } = req.body;

    // Handle uploaded photos
    const photos = req.files ? req.files.map((f) => `/uploads/${f.filename}`) : [];

    const listing = await Listing.create({
      owner_id: req.user.id,
      title,
      location,
      rent,
      available_from,
      room_type: room_type || 'single',
      furnishing_status: furnishing_status || 'unfurnished',
      description: description || '',
      photos,
    });

    res.status(201).json({ message: 'Listing created.', listing });
  } catch (err) {
    console.error('Create listing error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/listings — Owner's own listings
 */
const getMyListings = async (req, res) => {
  try {
    const listings = await Listing.findAll({
      where: { owner_id: req.user.id },
      order: [['created_at', 'DESC']],
    });
    res.json({ listings });
  } catch (err) {
    console.error('Get listings error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/listings/search — Tenant browse/search with filters & compatibility scores
 */
const searchListings = async (req, res) => {
  try {
    const { location, budget_min, budget_max, room_type, furnishing_status } = req.query;

    const where = { is_filled: false };

    if (location) {
      where.location = { [Op.iLike]: `%${location}%` };
    }
    if (budget_min) {
      where.rent = { ...where.rent, [Op.gte]: parseFloat(budget_min) };
    }
    if (budget_max) {
      where.rent = { ...where.rent, [Op.lte]: parseFloat(budget_max) };
    }
    if (room_type) {
      where.room_type = room_type;
    }
    if (furnishing_status) {
      where.furnishing_status = furnishing_status;
    }

    const listings = await Listing.findAll({
      where,
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
      ],
      order: [['created_at', 'DESC']],
    });

    // If authenticated tenant, attach compatibility scores
    if (req.user && req.user.role === 'tenant') {
      const tenantProfile = await TenantProfile.findOne({ where: { user_id: req.user.id } });

      if (tenantProfile) {
        // Compute scores for any listings that don't have one yet
        const existingScores = await CompatibilityScore.findAll({
          where: { tenant_id: req.user.id },
        });
        const scoredListingIds = new Set(existingScores.map((s) => s.listing_id));

        const unscoredListings = listings.filter((l) => !scoredListingIds.has(l.id));
        for (const listing of unscoredListings) {
          const { computeScoreForPair } = require('../services/scoringService');
          await computeScoreForPair(req.user.id, listing.id);
        }

        // Fetch all scores for this tenant
        const allScores = await CompatibilityScore.findAll({
          where: {
            tenant_id: req.user.id,
            listing_id: { [Op.in]: listings.map((l) => l.id) },
          },
        });

        const scoreMap = {};
        allScores.forEach((s) => {
          scoreMap[s.listing_id] = {
            score: s.score,
            explanation: s.explanation,
            is_fallback: s.is_fallback,
          };
        });

        // Attach scores and sort by score DESC
        const listingsWithScores = listings.map((l) => ({
          ...l.toJSON(),
          compatibility: scoreMap[l.id] || null,
        }));

        listingsWithScores.sort((a, b) => {
          const scoreA = a.compatibility?.score ?? -1;
          const scoreB = b.compatibility?.score ?? -1;
          return scoreB - scoreA;
        });

        return res.json({ listings: listingsWithScores });
      }
    }

    res.json({ listings: listings.map((l) => l.toJSON()) });
  } catch (err) {
    console.error('Search listings error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/listings/:id — Single listing detail
 */
const getListingById = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id, {
      include: [
        { model: User, as: 'owner', attributes: ['id', 'name', 'email'] },
      ],
    });

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    // If tenant, attach score
    if (req.user && req.user.role === 'tenant') {
      const score = await CompatibilityScore.findOne({
        where: { tenant_id: req.user.id, listing_id: listing.id },
      });
      return res.json({
        listing: { ...listing.toJSON(), compatibility: score || null },
      });
    }

    res.json({ listing });
  } catch (err) {
    console.error('Get listing error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * PUT /api/listings/:id — Owner updates listing
 */
const updateListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized to edit this listing.' });
    }

    const { title, location, rent, available_from, room_type, furnishing_status, description } = req.body;

    if (title !== undefined) listing.title = title;
    if (location !== undefined) listing.location = location;
    if (rent !== undefined) listing.rent = rent;
    if (available_from !== undefined) listing.available_from = available_from;
    if (room_type !== undefined) listing.room_type = room_type;
    if (furnishing_status !== undefined) listing.furnishing_status = furnishing_status;
    if (description !== undefined) listing.description = description;

    // Handle new photos
    if (req.files && req.files.length > 0) {
      const newPhotos = req.files.map((f) => `/uploads/${f.filename}`);
      listing.photos = [...(listing.photos || []), ...newPhotos];
    }

    await listing.save();

    // Recompute scores for this listing
    recomputeForListing(listing.id).catch((err) =>
      console.error('Recompute for listing error:', err)
    );

    res.json({ message: 'Listing updated.', listing });
  } catch (err) {
    console.error('Update listing error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * DELETE /api/listings/:id — Owner deletes listing
 */
const deleteListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.owner_id !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Not authorized to delete this listing.' });
    }

    await CompatibilityScore.destroy({ where: { listing_id: listing.id } });
    await listing.destroy();

    res.json({ message: 'Listing deleted.' });
  } catch (err) {
    console.error('Delete listing error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * PATCH /api/listings/:id/fill — Toggle is_filled
 */
const toggleFill = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);

    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }
    if (listing.owner_id !== req.user.id) {
      return res.status(403).json({ error: 'Not authorized.' });
    }

    listing.is_filled = !listing.is_filled;
    await listing.save();

    res.json({ message: `Listing marked as ${listing.is_filled ? 'filled' : 'available'}.`, listing });
  } catch (err) {
    console.error('Toggle fill error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = {
  createListing,
  getMyListings,
  searchListings,
  getListingById,
  updateListing,
  deleteListing,
  toggleFill,
};
