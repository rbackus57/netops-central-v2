const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const prisma = require('../prisma');

router.get('/executive-summary', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const [msps, tenants, agents, devices, alerts, connectors] = await Promise.all([
      prisma.msp.findMany({ include: { _count: { select: { tenants: true, users: true } } } }),
      prisma.tenant.findMany({
        include: {
          msp: { select: { name: true } },
          _count: { select: { agents: true, devices: true, alerts: true } }
        }
      }),
      prisma.agent.findMany({ select: { isOnline: true, connectorType: true, tenantId: true } }),
      prisma.device.findMany({ select: { isOnline: true, connectorType: true, tenantId: true } }),
      prisma.alert.findMany({
        where: { isResolved: false },
        select: { severity: true, connectorType: true, tenantId: true, createdAt: true }
      }),
      prisma.connector.findMany({
        select: { type: true, label: true, isActive: true, lastSyncAt: true, syncStatus: true }
      }),
    ]);

    const agentsOnline = agents.filter(a => a.isOnline).length;
    const devicesOnline = devices.filter(d => d.isOnline).length;
    const connectorsHealthy = connectors.filter(c => c.syncStatus === 'ok').length;

    const alertsBySeverity = {
      CRITICAL: alerts.filter(a => a.severity === 'CRITICAL').length,
      HIGH: alerts.filter(a => a.severity === 'HIGH').length,
      MEDIUM: alerts.filter(a => a.severity === 'MEDIUM').length,
      LOW: alerts.filter(a => a.severity === 'LOW').length,
      INFO: alerts.filter(a => a.severity === 'INFO').length,
    };

    const tenantSummaries = tenants.map(t => ({
      id: t.id,
      name: t.name,
      msp: t.msp?.name,
      isActive: t.isActive,
      agents: t._count.agents,
      agentsOnline: agents.filter(a => a.tenantId === t.id && a.isOnline).length,
      devices: t._count.devices,
      alerts: t._count.alerts,
      criticalAlerts: alerts.filter(a => a.tenantId === t.id && a.severity === 'CRITICAL').length,
      highAlerts: alerts.filter(a => a.tenantId === t.id && a.severity === 'HIGH').length,
    }));

    return res.json({
      generatedAt: new Date().toISOString(),
      platform: {
        msps: msps.length,
        tenants: tenants.length,
        connectors: connectors.length,
        connectorsHealthy,
      },
      endpoints: {
        agents: agents.length,
        agentsOnline,
        agentsOffline: agents.length - agentsOnline,
        devices: devices.length,
        devicesOnline,
      },
      alerts: {
        total: alerts.length,
        bySeverity: alertsBySeverity,
      },
      connectors: connectors.map(c => ({
        type: c.type,
        label: c.label,
        isActive: c.isActive,
        lastSyncAt: c.lastSyncAt,
        syncStatus: c.syncStatus,
      })),
      tenants: tenantSummaries,
    });
  } catch (err) {
    console.error('executive summary error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/agent-health', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: [{ isOnline: 'desc' }, { hostname: 'asc' }],
      include: {
        tenant: { select: { name: true, msp: { select: { name: true } } } }
      }
    });

    const online = agents.filter(a => a.isOnline).length;
    const offline = agents.filter(a => !a.isOnline).length;

    const byConnector = agents.reduce((acc, a) => {
      acc[a.connectorType] = (acc[a.connectorType] || 0) + 1;
      return acc;
    }, {});

    const byPlatform = agents.reduce((acc, a) => {
      const plat = a.platform || 'unknown';
      acc[plat] = (acc[plat] || 0) + 1;
      return acc;
    }, {});

    const offlineAgents = agents.filter(a => !a.isOnline).map(a => ({
      ...a,
      offlineSince: a.lastSeenAt
        ? Math.round((Date.now() - new Date(a.lastSeenAt)) / 1000 / 60 / 60)
        : null,
    }));

    return res.json({
      generatedAt: new Date().toISOString(),
      summary: { total: agents.length, online, offline },
      byConnector,
      byPlatform,
      agents,
      offlineAgents,
    });
  } catch (err) {
    console.error('agent health report error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/patch-compliance', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: [{ hasPatchesPending: 'desc' }, { needsReboot: 'desc' }, { hostname: 'asc' }],
      include: {
        tenant: { select: { name: true, msp: { select: { name: true } } } }
      }
    });

    const total = agents.length;
    const patchesPending = agents.filter(a => a.hasPatchesPending).length;
    const needsReboot = agents.filter(a => a.needsReboot).length;
    const fullyPatched = agents.filter(a => !a.hasPatchesPending && !a.needsReboot).length;
    const complianceRate = total > 0 ? Math.round(fullyPatched / total * 100) : 100;

    return res.json({
      generatedAt: new Date().toISOString(),
      summary: { total, patchesPending, needsReboot, fullyPatched, complianceRate },
      agents,
    });
  } catch (err) {
    console.error('patch compliance report error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/patch-summary', authenticate, async (req, res) => {
  try {
    const agents = await prisma.agent.findMany({
      select: { hasPatchesPending: true, needsReboot: true }
    });
    const total = agents.length;
    const patchesPending = agents.filter(a => a.hasPatchesPending).length;
    const needsReboot = agents.filter(a => a.needsReboot).length;
    const fullyPatched = agents.filter(a => !a.hasPatchesPending && !a.needsReboot).length;
    const complianceRate = total > 0 ? Math.round(fullyPatched / total * 100) : 100;
    return res.json({ total, patchesPending, needsReboot, fullyPatched, complianceRate });
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/backup-status', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const jobs = await prisma.backupJob.findMany({
      orderBy: { startTime: 'desc' },
      include: {
        tenant: { select: { name: true, msp: { select: { name: true } } } }
      }
    });

    const total = jobs.length;
    const succeeded = jobs.filter(j => j.status === 'Completed').length;
    const failed = jobs.filter(j => j.status === 'Failed').length;
    const inProgress = jobs.filter(j => j.status === 'InProgress').length;
    const successRate = total > 0 ? Math.round(succeeded / (succeeded + failed) * 100) : 100;

    const byEntity = {};
    for (const job of jobs) {
      const name = job.entityName || 'Unknown';
      if (!byEntity[name]) byEntity[name] = { name, total: 0, succeeded: 0, failed: 0, lastRun: null, lastStatus: null };
      byEntity[name].total++;
      if (job.status === 'Completed') byEntity[name].succeeded++;
      if (job.status === 'Failed') byEntity[name].failed++;
      if (!byEntity[name].lastRun || (job.startTime && job.startTime > byEntity[name].lastRun)) {
        byEntity[name].lastRun = job.startTime;
        byEntity[name].lastStatus = job.status;
      }
    }

    return res.json({
      generatedAt: new Date().toISOString(),
      summary: { total, succeeded, failed, inProgress, successRate },
      byEntity: Object.values(byEntity),
      recentJobs: jobs.slice(0, 50),
    });
  } catch (err) {
    console.error('backup status report error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/tickets', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const connector = await prisma.connector.findFirst({
      where: { type: 'ITFLOW', isActive: true }
    });
    if (!connector) return res.status(404).json({ error: 'No ITFlow connector configured' });

    const cache = connector.credentials?._cache;
    if (!cache) return res.json({ tickets: [], clients: [], summary: {} });

    const tickets = cache.tickets || [];
    const clients = cache.clients || [];

    const TICKET_STATUS_MAP = { '1': 'Open', '2': 'Waiting', '3': 'Resolved', '4': 'Closed' };

    const total = tickets.length;
    const open = tickets.filter(t => t.ticket_status === '1').length;
    const waiting = tickets.filter(t => t.ticket_status === '2').length;
    const resolved = tickets.filter(t => t.ticket_status === '3').length;
    const closed = tickets.filter(t => t.ticket_status === '4').length;

    const byClient = {};
    for (const ticket of tickets) {
      const client = clients.find(c => c.client_id === ticket.ticket_client_id);
      const clientName = client?.client_name || `Client #${ticket.ticket_client_id}`;
      if (!byClient[clientName]) byClient[clientName] = { name: clientName, total: 0, open: 0, waiting: 0, resolved: 0, closed: 0 };
      byClient[clientName].total++;
      const status = TICKET_STATUS_MAP[ticket.ticket_status];
      if (status) byClient[clientName][status.toLowerCase()]++;
    }

    const byPriority = {};
    for (const ticket of tickets) {
      const priority = ticket.ticket_priority || 'Unknown';
      byPriority[priority] = (byPriority[priority] || 0) + 1;
    }

    return res.json({
      generatedAt: new Date().toISOString(),
      cachedAt: cache.cachedAt,
      summary: { total, open, waiting, resolved, closed },
      byClient: Object.values(byClient),
      byPriority,
      tickets: tickets.map(t => ({
        ...t,
        ticket_status_label: TICKET_STATUS_MAP[t.ticket_status] || t.ticket_status,
        client_name: clients.find(c => c.client_id === t.ticket_client_id)?.client_name || `Client #${t.ticket_client_id}`,
      })),
    });
  } catch (err) {
    console.error('ticket report error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
