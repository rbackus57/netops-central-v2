const prisma = require('../prisma');
const bcrypt = require('bcryptjs');

const listUsers = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { mspId: req.user.mspId };
    const users = await prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true, lastLoginAt: true,
        mspId: true, tenantId: true, createdAt: true,
        msp: { select: { name: true } },
        tenant: { select: { name: true } },
      }
    });
    return res.json(users);
  } catch (err) {
    console.error('listUsers error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const getUser = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true, lastLoginAt: true,
        mspId: true, tenantId: true, createdAt: true,
        msp: { select: { name: true } },
        tenant: { select: { name: true } },
      }
    });
    if (!user) return res.status(404).json({ error: 'User not found' });
    return res.json(user);
  } catch (err) {
    console.error('getUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createUser = async (req, res) => {
  const { email, password, firstName, lastName, role, mspId, tenantId } = req.body;
  if (!email || !password || !role) {
    return res.status(400).json({ error: 'email, password, and role are required' });
  }
  try {
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { email, passwordHash, firstName, lastName, role, mspId, tenantId },
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true, mspId: true, tenantId: true, createdAt: true,
      }
    });
    return res.status(201).json(user);
  } catch (err) {
    if (err.code === 'P2002') {
      return res.status(409).json({ error: 'Email already exists' });
    }
    console.error('createUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const updateUser = async (req, res) => {
  const { firstName, lastName, role, isActive, password } = req.body;
  try {
    const data = { firstName, lastName, role, isActive };
    if (password) {
      data.passwordHash = await bcrypt.hash(password, 12);
    }
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: {
        id: true, email: true, firstName: true, lastName: true,
        role: true, isActive: true, mspId: true, tenantId: true,
      }
    });
    return res.json(user);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'User not found' });
    console.error('updateUser error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { listUsers, getUser, createUser, updateUser };
