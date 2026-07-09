const { TenantProfile } = require('../models');
const { recomputeForTenant } = require('../services/scoringService');

/**
 * POST /api/tenant-profile — Create tenant profile
 */
const createProfile = async (req, res) => {
  try {
    const existing = await TenantProfile.findOne({ where: { user_id: req.user.id } });
    if (existing) {
      return res.status(400).json({ error: 'Profile already exists. Use PUT to update.' });
    }

    const { preferred_location, budget_min, budget_max, move_in_date } = req.body;

    const profile = await TenantProfile.create({
      user_id: req.user.id,
      preferred_location,
      budget_min,
      budget_max,
      move_in_date: move_in_date || null,
    });

    res.status(201).json({ message: 'Profile created.', profile });
  } catch (err) {
    console.error('Create profile error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * PUT /api/tenant-profile — Update tenant profile
 */
const updateProfile = async (req, res) => {
  try {
    const profile = await TenantProfile.findOne({ where: { user_id: req.user.id } });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found. Create one first.' });
    }

    const { preferred_location, budget_min, budget_max, move_in_date } = req.body;

    if (preferred_location !== undefined) profile.preferred_location = preferred_location;
    if (budget_min !== undefined) profile.budget_min = budget_min;
    if (budget_max !== undefined) profile.budget_max = budget_max;
    if (move_in_date !== undefined) profile.move_in_date = move_in_date;

    await profile.save();

    // Recompute scores for this tenant
    recomputeForTenant(req.user.id).catch((err) =>
      console.error('Recompute for tenant error:', err)
    );

    res.json({ message: 'Profile updated.', profile });
  } catch (err) {
    console.error('Update profile error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

/**
 * GET /api/tenant-profile — Get current tenant's profile
 */
const getProfile = async (req, res) => {
  try {
    const profile = await TenantProfile.findOne({ where: { user_id: req.user.id } });
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found.' });
    }
    res.json({ profile });
  } catch (err) {
    console.error('Get profile error:', err);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

module.exports = { createProfile, updateProfile, getProfile };
