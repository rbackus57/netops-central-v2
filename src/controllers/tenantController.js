const prisma = require('../prisma');

const listTenants = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN'
      ? {}
      : { mspId: req.user.mspId };

    const tenants = await prisma.tenant.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        msp: { select: { name: true, slug: true } },
        _count: { select: { agents: true, devices: true, alerts: true } }
      }
    });
    return res.json(tenants);
  } catch (err) {
    console.error('listTenants error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getTenant = async (req, res) => {
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { id: req.params.id },
      include: {
        msp: { select: { name: true, slug: true } },
        connectors: true,
        _count: { select: { agents: true, devices: true, alerts: true } }
      }
    });
    if (!tenant) return res.status(404).json({ error: 'Tenant not found' });
    return res.json(tenant);
  } catch (err) {
    console.error('getTenant error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createTenant = async (req, res) => {
  const { mspId, name, slug, email, phone, address } = req.body;
  if (!mspId || !name || !slug) {
    return res.status(400).json({ error: 'mspId, name, and slug are required' });
  }
  try {
    const tenant = await prisma.tenant.create({
      data: { mspId, name, slug, email, phone, address }
    });
    return res.status(201).json(tenant);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Tenant slug already exists for this MSP' });
    }
    console.error('createTenant error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateTenant = async (req, res) => {
  const { name, email, phone, address, isActive } = req.body;
  try {
    const tenant = await prisma.tenant.update({
      where: { id: req.params.id },
      data: { name, email, phone, address, isActive }
    });
    return res.json(tenant);
  } catch (err) {
    if (err.code === 'P2025') {
      return res.status(404).json({ error: 'Tenant not found' });
    }
    console.error('updateTenant error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { listTenants, getTenant, createTenant, updateTenant };
