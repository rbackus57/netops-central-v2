const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const prisma = require('../prisma');

router.get('/', authenticate, async (req, res) => {
  try {
    const where = { isResolved: false };
    if (req.query.severity) where.severity = req.query.severity;
    if (req.query.connectorType) where.connectorType = req.query.connectorType;
    const alerts = await prisma.alert.findMany({
      where,
      orderBy: [{ severity: 'asc' }, { createdAt: 'desc' }],
      include: {
        tenant: { select: { name: true } },
        agent: { select: { hostname: true } },
      }
    });
    return res.json(alerts);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/:id/resolve', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN', 'MSP_TECH'), async (req, res) => {
  try {
    const alert = await prisma.alert.update({
      where: { id: req.params.id },
      data: { isResolved: true, resolvedAt: new Date() }
    });
    return res.json(alert);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Alert not found' });
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.patch('/resolve-all', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const result = await prisma.alert.updateMany({
      where: { isResolved: false },
      data: { isResolved: true, resolvedAt: new Date() }
    });
    return res.json({ resolved: result.count });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
