const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const prisma = require('../prisma');

router.get('/', authenticate, async (req, res) => {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: { isOnline: 'desc' },
    });
    return res.json(agents);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
