const express = require('express');
const router = express.Router();
const { listTenants, getTenant, createTenant, updateTenant } = require('../controllers/tenantController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN', 'MSP_TECH'), listTenants);
router.get('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN', 'MSP_TECH'), getTenant);
router.post('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), createTenant);
router.patch('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), updateTenant);

module.exports = router;
