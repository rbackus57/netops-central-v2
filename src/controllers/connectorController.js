const prisma = require('../prisma');
const { getConnector, getSupportedTypes } = require('../connectors/registry');

const listConnectors = async (req, res) => {
  try {
    const where = req.user.role === 'SUPER_ADMIN' ? {} : { mspId: req.user.mspId };
    const connectors = await prisma.connector.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, type: true, label: true, baseUrl: true,
        isActive: true, lastSyncAt: true, syncStatus: true,
        tenantId: true, mspId: true, createdAt: true
      }
    });
    return res.json(connectors);
  } catch (err) {
    console.error('listConnectors error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const createConnector = async (req, res) => {
  const { tenantId, mspId, type, label, baseUrl, credentials } = req.body;
  if (!type || !label) {
    return res.status(400).json({ error: 'type and label are required' });
  }
  try {
    const connector = await prisma.connector.create({
      data: { tenantId, mspId, type, label, baseUrl, credentials }
    });
    return res.status(201).json(connector);
  } catch (err) {
    console.error('createConnector error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

const testConnector = async (req, res) => {
  try {
    const record = await prisma.connector.findUnique({ where: { id: req.params.id } });
    if (!record) return res.status(404).json({ error: 'Connector not found' });
    const connector = getConnector(record);
    const result = await connector.testConnection();
    return res.json(result);
  } catch (err) {
    console.error('testConnector error:', err.message);
    return res.status(500).json({ error: err.message });
  }
};

const syncConnector = async (req, res) => {
  try {
    const record = await prisma.connector.findUnique({ where: { id: req.params.id } });
    if (!record) return res.status(404).json({ error: 'Connector not found' });
    const connector = getConnector(record);
    const result = await connector.sync();
    return res.json(result);
  } catch (err) {
    console.error('syncConnector error:', err.message);
    return res.status(500).json({ error: err.message });
  }
};

const getSupportedConnectorTypes = (req, res) => {
  return res.json(getSupportedTypes());
};

const updateConnector = async (req, res) => {
  const { label, baseUrl, credentials, isActive } = req.body;
  try {
    const connector = await prisma.connector.update({
      where: { id: req.params.id },
      data: { label, baseUrl, credentials, isActive }
    });
    return res.json(connector);
  } catch (err) {
    if (err.code === 'P2025') return res.status(404).json({ error: 'Connector not found' });
    console.error('updateConnector error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
};

module.exports = { listConnectors, createConnector, updateConnector, testConnector, syncConnector, getSupportedConnectorTypes };
