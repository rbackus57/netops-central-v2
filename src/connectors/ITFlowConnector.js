const axios = require('axios');
const BaseConnector = require('./BaseConnector');
const prisma = require('../prisma');

class ITFlowConnector extends BaseConnector {
  constructor(connector) {
    super(connector);
    this.apiKey = connector.credentials?.apiKey;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 15000,
    });
  }

  async request(path) {
    const res = await this.client.get(path, {
      params: { api_key: this.apiKey }
    });
    return res.data?.data || [];
  }

  async testConnection() {
    try {
      const clients = await this.request('/api/v1/clients/read.php');
      return { success: true, clientCount: clients.length };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async sync() {
    this.log('Starting sync...');
    try {
      const [clients, tickets] = await Promise.all([
        this.request('/api/v1/clients/read.php'),
        this.request('/api/v1/tickets/read.php'),
      ]);

      await prisma.connector.update({
        where: { id: this.id },
        data: {
          lastSyncAt: new Date(),
          syncStatus: 'ok',
          credentials: {
            ...this.credentials,
            _cache: {
              clients,
              tickets,
              cachedAt: new Date().toISOString(),
            }
          }
        }
      });

      this.log(`Sync complete. Clients: ${clients.length}, Tickets: ${tickets.length}`);
      return { success: true, clients: clients.length, tickets: tickets.length };
    } catch (err) {
      await prisma.connector.update({
        where: { id: this.id },
        data: { syncStatus: `error: ${err.message}` }
      });
      this.error(err.message);
      return { success: false, error: err.message };
    }
  }
}

module.exports = ITFlowConnector;
