const { Message, Interest, User, Listing } = require('../models');

/**
 * GET /api/conversations/:interestId/messages — Load chat history
 */
const getMessages = async (req, res) => {
  try {
    const interestId = req.params.interestId;

    // Verify interest exists and is accepted
    const interest = await Interest.findByPk(interestId, {
      include: [{ model: Listing, as: 'listing' }],
    });

    if (!interest) {
      return res.status(404).json({ error: 'Conversation not found.' });
    }

    if (interest.status !== 'accepted') {
      return res.status(403).json({ error: 'Chat is not available until interest is accepted.' });
    }

    // Verify user is part of this conversation
    const isParticipant =
      req.user.id === interest.tenant_id ||
      req.user.id === interest.listing.owner_id;

    if (!isParticipant) {
      return res.status(403).json({ error: 'Not authorized to view this conversation.' });
    }

    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const offset = (page - 1) * limit;

    const { count, rows: messages } = await Message.findAndCountAll({
      where: { interest_id: interestId },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name'] },
        { model: User, as: 'receiver', attributes: ['id', 'name'] },
      ],
      order: [['created_at', 'ASC']],
      limit,
      offset,
    });

    res.json({
      messages,
      pagination: {
        total: count,
        page,
        limit,
        pages: Math.ceil(count / limit),
      },
    });
  } catch (err) {
    console.error('Get messages error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { getMessages };
