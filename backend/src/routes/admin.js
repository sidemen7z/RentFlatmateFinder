const router = require('express').Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  getUsers,
  toggleUserStatus,
  getAllListings,
  removeListing,
  getStats,
} = require('../controllers/adminController');

// All admin routes require admin role
router.use(authenticate, authorize('admin'));

router.get('/users', getUsers);
router.patch('/users/:id', toggleUserStatus);
router.get('/listings', getAllListings);
router.delete('/listings/:id', removeListing);
router.get('/stats', getStats);

module.exports = router;
