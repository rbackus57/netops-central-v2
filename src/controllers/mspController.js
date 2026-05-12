const prisma = require('../prisma');

const listMsps = async (req, res) => {
  try {
    const msps = await prisma.msp.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { tenants: true, users: true } } }
    });
    return res.json(msps);
  } catch (err) {
    console.error('listMsps error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getMsp = async (req, res) => {
  try {
    const msp = await prisma.msp.findUnique({
      where: { id: req.params.id },
      include: { tenants: true, _count: { select: { users: true } } }
    });
    if (!msp) return res.status(404).json({ error: 'MSP not found' });
    return res.json(msp);
  } catch (err) {
    console.error('getMsp error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createMsp = async (req, res) => {
  const { name, slug, email, phone, logoUrl } = req.body;
  if (!name || !slug || !email) {
    return res.status(400).json({ error: 'name, slug, and email are required' });
  }
  try {
    const msp = await prisma.msp.create({
      data: { name, slug, email, phone, logoUrl }
    });
    return res.status(201).json(msp);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'MSP slug already exists' });
    }
    console.error('createMsp error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateMsp = async (req, res) => {
  const { name, email, phone, logoUrl, isActive } = req.body;
  try {
    const msp = await prisma.msp.update({
      where: { id: req.params.id },
      data: { name, email, phone, logoUrl, isActive }
    });
    return res.json(msp);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'MSP not found' });
    }
    console.error('updateMsp error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { listMsps, getMsp, createMsp, updateMsp };
