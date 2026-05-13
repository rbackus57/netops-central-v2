const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const prisma = require('../prisma');

// Get cached PSA data from connector
const getPSAConnector = async () => {
  return await prisma.connector.findFirst({
    where: { type: 'ITFLOW', isActive: true }
  });
};

router.get('/clients', authenticate, async (req, res) => {
  try {
    const connector = await getPSAConnector();
    if (!connector) return res.status(404).json({ error: 'No ITFlow connector configured' });
    const cache = connector.credentials?._cache;
    if (!cache) return res.json([]);
    return res.json(cache.clients || []);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/tickets', authenticate, async (req, res) => {
  try {
    const connector = await getPSAConnector();
    if (!connector) return res.status(404).json({ error: 'No ITFlow connector configured' });
    const cache = connector.credentials?._cache;
    if (!cache) return res.json([]);
    let tickets = cache.tickets || [];
    if (req.query.status) {
      tickets = tickets.filter(t => t.ticket_status === req.query.status);
    }
    return res.json(tickets);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/summary', authenticate, async (req, res) => {
  try {
    const connector = await getPSAConnector();
    if (!connector) return res.status(404).json({ error: 'No ITFlow connector configured' });
    const cache = connector.credentials?._cache;
    if (!cache) return res.json({ clients: 0, tickets: 0, open: 0, cachedAt: null });
    const tickets = cache.tickets || [];
    const open = tickets.filter(t => t.ticket_status === '1').length;
    return res.json({
      clients: (cache.clients || []).length,
      tickets: tickets.length,
      open,
      cachedAt: cache.cachedAt,
    });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
