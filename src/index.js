const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const authRoutes = require('./routes/auth');
const app = express();
const mspRoutes = require('./routes/msps');
const tenantRoutes = require('./routes/tenants');
const connectorRoutes = require('./routes/connectors');
const agentRoutes = require('./routes/agents');
const alertRoutes = require('./routes/alerts');
const deviceRoutes = require('./routes/devices');
const userRoutes = require('./routes/users');
const queueRoutes = require('./routes/queue');
const { createWorker, scheduleAllConnectors } = require('./jobs/syncConnectors');
const psaRoutes = require('./routes/psa');
const reportRoutes = require('./routes/reports');
const billingRoutes = require('./routes/billing');

app.use(helmet());
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());
app.use('/api/auth', authRoutes);
app.use('/api/msps', mspRoutes);
app.use('/api/tenants', tenantRoutes);
app.use('/api/connectors', connectorRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/alerts', alertRoutes);
app.use('/api/devices', deviceRoutes);
app.use('/api/users', userRoutes);
app.use('/api/queue', queueRoutes);
app.use('/api/psa', psaRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/billing', billingRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() });
});

app.use(express.static(path.join(__dirname, '../public')));
app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, '../public', 'index.html'));
});

// Start BullMQ worker and schedule connectors
const worker = createWorker();
scheduleAllConnectors().catch(err => console.error('Failed to schedule connectors:', err));

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`NetOps Central v2 running on port ${PORT}`);
});

module.exports = app;
