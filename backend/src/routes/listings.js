const router = require('express').Router();
const multer = require('multer');
const path = require('path');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createListing,
  getMyListings,
  searchListings,
  getListingById,
  updateListing,
  deleteListing,
  toggleFill,
} = require('../controllers/listingController');

// Multer config for photo uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|webp|gif/;
    const ext = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mime = allowedTypes.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Only image files are allowed.'));
  },
});

// Search/browse — accessible to all authenticated users (tenant gets scores)
router.get('/search', authenticate, searchListings);

// Owner: get own listings
router.get('/mine', authenticate, authorize('owner'), getMyListings);

// Owner: create listing
router.post(
  '/',
  authenticate,
  authorize('owner'),
  upload.array('photos', 5),
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('location').trim().notEmpty().withMessage('Location is required.'),
    body('rent').isFloat({ min: 0 }).withMessage('Rent must be a positive number.'),
    body('available_from').isDate().withMessage('Valid available_from date is required.'),
  ],
  validate,
  createListing
);

// Get single listing
router.get('/:id', authenticate, getListingById);

// Owner: update listing
router.put(
  '/:id',
  authenticate,
  authorize('owner'),
  upload.array('photos', 5),
  updateListing
);

// Owner: delete listing
router.delete('/:id', authenticate, authorize('owner', 'admin'), deleteListing);

// Owner: toggle fill
router.patch('/:id/fill', authenticate, authorize('owner'), toggleFill);

module.exports = router;
