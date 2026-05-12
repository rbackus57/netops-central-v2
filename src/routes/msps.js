const express = require('express');
const router = express.Router();
const { listMsps, getMsp, createMsp, updateMsp } = require('../controllers/mspController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('SUPER_ADMIN'), listMsps);
router.get('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), getMsp);
router.post('/', authenticate, authorize('SUPER_ADMIN'), createMsp);
router.patch('/:id', authenticate, authorize('SUPER_ADMIN'), updateMsp);

module.exports = router;
