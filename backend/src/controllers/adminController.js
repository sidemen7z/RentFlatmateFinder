const { Op } = require('sequelize');
const { User, Listing, Interest, TenantProfile, CompatibilityScore } = require('../models');

/**
 * GET /api/admin/users — List all users with search
 */
const getUsers = async (req, res) => {
  try {
    const { search, role, page = 1, limit = 20 } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }
    if (role) {
      where.role = role;
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: users } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password_hash'] },
      include: [{ model: TenantProfile, as: 'tenantProfile', required: false }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset,
    });

    res.json({
      users,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Admin get users error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * PATCH /api/admin/users/:id — Activate/deactivate user
 */
const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ error: 'Cannot deactivate admin accounts.' });
    }

    user.is_active = !user.is_active;
    await user.save();

    res.json({
      message: `User ${user.is_active ? 'activated' : 'deactivated'}.`,
      user: { id: user.id, name: user.name, email: user.email, is_active: user.is_active },
    });
  } catch (err) {
    console.error('Toggle user status error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/admin/listings — List all listings
 */
const getAllListings = async (req, res) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const where = {};

    if (search) {
      where[Op.or] = [
        { title: { [Op.iLike]: `%${search}%` } },
        { location: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const offset = (parseInt(page) - 1) * parseInt(limit);

    const { count, rows: listings } = await Listing.findAndCountAll({
      where,
      include: [{ model: User, as: 'owner', attributes: ['id', 'name', 'email'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit),
      offset,
    });

    res.json({
      listings,
      pagination: {
        total: count,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(count / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('Admin get listings error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * DELETE /api/admin/listings/:id — Remove a listing
 */
const removeListing = async (req, res) => {
  try {
    const listing = await Listing.findByPk(req.params.id);
    if (!listing) {
      return res.status(404).json({ error: 'Listing not found.' });
    }

    await CompatibilityScore.destroy({ where: { listing_id: listing.id } });
    await listing.destroy();

    res.json({ message: 'Listing removed by admin.' });
  } catch (err) {
    console.error('Admin remove listing error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/admin/stats — Platform activity stats
 */
const getStats = async (req, res) => {
  try {
    const [
      totalUsers,
      totalTenants,
      totalOwners,
      totalListings,
      activeListings,
      filledListings,
      totalInterests,
      acceptedMatches,
      declinedInterests,
      pendingInterests,
    ] = await Promise.all([
      User.count(),
      User.count({ where: { role: 'tenant' } }),
      User.count({ where: { role: 'owner' } }),
      Listing.count(),
      Listing.count({ where: { is_filled: false } }),
      Listing.count({ where: { is_filled: true } }),
      Interest.count(),
      Interest.count({ where: { status: 'accepted' } }),
      Interest.count({ where: { status: 'declined' } }),
      Interest.count({ where: { status: 'pending' } }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalTenants,
        totalOwners,
        totalListings,
        activeListings,
        filledListings,
        totalInterests,
        acceptedMatches,
        declinedInterests,
        pendingInterests,
      },
    });
  } catch (err) {
    console.error('Admin stats error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { getUsers, toggleUserStatus, getAllListings, removeListing, getStats };
