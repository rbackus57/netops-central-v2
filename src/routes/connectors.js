const express = require('express');
const router = express.Router();
const {
  listConnectors, createConnector, updateConnector,
  testConnector, syncConnector, getSupportedConnectorTypes
} = require('../controllers/connectorController');
const { authenticate, authorize } = require('../middleware/auth');

router.get('/types', authenticate, getSupportedConnectorTypes);
router.get('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN', 'MSP_TECH'), listConnectors);
router.post('/', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), createConnector);
router.patch('/:id', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), updateConnector);
router.post('/:id/test', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), testConnector);
router.post('/:id/sync', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), syncConnector);

module.exports = router;
