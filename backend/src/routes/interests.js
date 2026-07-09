const router = require('express').Router();
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { sendInterest, respondToInterest, getInterests } = require('../controllers/interestController');

// Get interests (role-based)
router.get('/', authenticate, authorize('tenant', 'owner'), getInterests);

// Tenant: send interest
router.post(
  '/',
  authenticate,
  authorize('tenant'),
  [
    body('listing_id').isInt().withMessage('Valid listing ID is required.'),
  ],
  validate,
  sendInterest
);

// Owner: accept/decline interest
router.patch(
  '/:id',
  authenticate,
  authorize('owner'),
  [
    body('status').isIn(['accepted', 'declined']).withMessage('Status must be accepted or declined.'),
  ],
  validate,
  respondToInterest
);

module.exports = router;
