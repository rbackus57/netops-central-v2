const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const {
  listTiers, createTier, updateTier, deleteTier,
  getBillingProfile, upsertBillingProfile,
  generateSnapshot, listSnapshots, exportCSV,
} = require('../controllers/billingController');

const superAdmin = authorize('SUPER_ADMIN');
const adminOrSuper = authorize('SUPER_ADMIN', 'MSP_ADMIN');

// Tiers
router.get('/tiers', authenticate, adminOrSuper, listTiers);
router.post('/tiers', authenticate, superAdmin, createTier);
router.patch('/tiers/:id', authenticate, superAdmin, updateTier);
router.delete('/tiers/:id', authenticate, superAdmin, deleteTier);

// Billing profiles
router.get('/profile/:mspId', authenticate, adminOrSuper, getBillingProfile);
router.put('/profile/:mspId', authenticate, superAdmin, upsertBillingProfile);

// Snapshots
router.post('/snapshot/:mspId', authenticate, superAdmin, generateSnapshot);
router.get('/snapshots', authenticate, adminOrSuper, listSnapshots);
router.get('/snapshots/:mspId', authenticate, adminOrSuper, listSnapshots);

// Export
router.get('/export/csv', authenticate, superAdmin, exportCSV);

module.exports = router;
