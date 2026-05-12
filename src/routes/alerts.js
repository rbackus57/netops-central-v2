const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const prisma = require('../prisma');

router.get('/', authenticate, async (req, res) => {
  try {
    const alerts = await prisma.alert.findMany({
      where: { isResolved: false },
      orderBy: { createdAt: 'desc' },
    });
    return res.json(alerts);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
