const express = require('express');
const router = express.Router();
const { listUsers, getUser, createUser, updateUser } = require('../controllers/userController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), listUsers);
router.get('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), getUser);
router.post('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), createUser);
router.patch('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), updateUser);

module.exports = router;
