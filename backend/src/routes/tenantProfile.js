const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { createProfile, updateProfile, getProfile } = require('../controllers/tenantProfileController');

router.get('/', authenticate, authorize('tenant'), getProfile);

router.post(
  '/',
  authenticate,
  authorize('tenant'),
  [
    body('preferred_location').trim().notEmpty().withMessage('Preferred location is required.'),
    body('budget_min').isFloat({ min: 0 }).withMessage('Budget min must be a positive number.'),
    body('budget_max').isFloat({ min: 0 }).withMessage('Budget max must be a positive number.'),
  ],
  validate,
  createProfile
);

router.put(
  '/',
  authenticate,
  authorize('tenant'),
  updateProfile
);

module.exports = router;
