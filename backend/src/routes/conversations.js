const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { getMessages } = require('../controllers/messageController');

// Get conversation messages (paginated)
router.get('/:interestId/messages', authenticate, getMessages);

module.exports = router;
