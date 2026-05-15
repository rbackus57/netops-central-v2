const axios = require('axios');
const BaseConnector = require('./BaseConnector');
const prisma = require('../prisma');

class TacticalRMMConnector extends BaseConnector {
  constructor(connector) {
    super(connector);
    this.apiKey = connector.credentials?.apiKey;
    this.client = axios.create({
      baseURL: this.baseUrl,
      headers: { 'X-API-KEY': this.apiKey },
      timeout: 15000,
    });
  }

  async testConnection() {
    try {
      const res = await this.client.get('/agents/');
      return { success: true, agentCount: res.data?.length ?? 0 };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async sync() {
    this.log('Starting sync...');
    try {
      const [agentsRes, alertsRes] = await Promise.all([
        this.client.get('/agents/'),
	this.client.post('/alerts/', { resolved: false }),
      ]);

      const agents = agentsRes.data || [];
      const alerts = alertsRes.data || [];

      // Upsert agents
      for (const agent of agents) {
        await prisma.agent.upsert({
          where: {
            tenantId_connectorType_externalId: {
              tenantId: this.tenantId,
              connectorType: 'TACTICAL_RMM',
              externalId: String(agent.agent_id),
            }
          },
          update: {
            hostname: agent.hostname,
            platform: agent.plat,
            osVersion: agent.operating_system,
            ipAddress: agent.local_ips,
            isOnline: agent.status === 'online',
            lastSeenAt: agent.last_seen ? new Date(agent.last_seen) : null,
            agentVersion: agent.version,
            tags: agent.site_name ? [agent.site_name] : [],
            rawData: agent,
	    hasPatchesPending: agent.has_patches_pending || false,
	    needsReboot: agent.needs_reboot || false,
          },
          create: {
            tenantId: this.tenantId,
            connectorType: 'TACTICAL_RMM',
            externalId: String(agent.agent_id),
            hostname: agent.hostname,
            platform: agent.plat,
            osVersion: agent.operating_system,
            ipAddress: agent.local_ips,
            isOnline: agent.status === 'online',
            lastSeenAt: agent.last_seen ? new Date(agent.last_seen) : null,
            agentVersion: agent.version,
            tags: agent.site_name ? [agent.site_name] : [],
            rawData: agent,
	    hasPatchesPending: agent.has_patches_pending || false,
	    needsReboot: agent.needs_reboot || false,
          }

        });
      }

      // Upsert alerts
      for (const alert of alerts) {
        await prisma.alert.upsert({
          where: { id: `trmm-${alert.id}` },
          update: {
            title: alert.message || 'TacticalRMM Alert',
            message: alert.message,
            severity: this.mapSeverity(alert.severity),
            isResolved: alert.resolved,
            rawData: alert,
          },
          create: {
            id: `trmm-${alert.id}`,
            tenantId: this.tenantId,
            connectorType: 'TACTICAL_RMM',
            title: alert.message || 'TacticalRMM Alert',
            message: alert.message,
            severity: this.mapSeverity(alert.severity),
            isResolved: alert.resolved,
            rawData: alert,
          }
        });
      }

      // Update connector sync status
      await prisma.connector.update({
        where: { id: this.id },
        data: { lastSyncAt: new Date(), syncStatus: 'ok' }
      });

      this.log(`Sync complete. Agents: ${agents.length}, Alerts: ${alerts.length}`);
      return { success: true, agents: agents.length, alerts: alerts.length };
    } catch (err) {
      await prisma.connector.update({
        where: { id: this.id },
        data: { syncStatus: `error: ${err.message}` }
      });
      this.error(err.message);
      return { success: false, error: err.message };
    }
  }

  mapSeverity(severity) {
    const map = { error: 'HIGH', warning: 'MEDIUM', info: 'INFO' };
    return map[severity?.toLowerCase()] || 'INFO';
  }
}

module.exports = TacticalRMMConnector;
