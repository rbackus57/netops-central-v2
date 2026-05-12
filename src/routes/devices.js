const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const prisma = require('../prisma');

router.get('/', authenticate, async (req, res) => {
  try {
    const devices = await prisma.device.findMany({
      orderBy: { isOnline: 'desc' },
    });
    return res.json(devices);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
