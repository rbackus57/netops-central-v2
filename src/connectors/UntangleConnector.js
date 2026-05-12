const axios = require('axios');
const https = require('https');
const BaseConnector = require('./BaseConnector');
const prisma = require('../prisma');

class UntangleConnector extends BaseConnector {
  constructor(connector) {
    super(connector);
    this.username = connector.credentials?.username;
    this.password = connector.credentials?.password;
    this.authCookie = null;
    this.nonce = null;
    this.rpcId = 1;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: 15000,
      httpsAgent: new https.Agent({ rejectUnauthorized: false }),
    });
  }

  async authenticate() {
    const res = await this.client.post('/auth/login', 
      new URLSearchParams({
        fragment: '',
        username: this.username,
        password: this.password,
        url: '/admin',
        realm: 'Administrator',
      }).toString(),
      {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        maxRedirects: 0,
        validateStatus: s => s === 302 || s === 200,
      }
    );

    const cookies = res.headers['set-cookie'] || [];
    let authCookie = null;
    for (const cookie of cookies) {
      if (cookie.startsWith('auth-')) {
        authCookie = cookie.split(';')[0];
        break;
      }
    }
    if (!authCookie) throw new Error('No auth cookie returned from Untangle');
    this.authCookie = authCookie;

    // Get nonce
    const nonceRes = await this.rpc('system.getNonce', [], true);
    this.nonce = nonceRes;
    return this.authCookie;
  }

  async rpc(method, params = [], skipNonce = false) {
    if (!this.authCookie) await this.authenticate();
    const res = await this.client.post('/admin/JSON-RPC', {
      id: this.rpcId++,
      nonce: skipNonce ? '' : this.nonce,
      method,
      params,
    }, {
      headers: { Cookie: this.authCookie }
    });
    if (res.data?.error) throw new Error(`RPC error: ${res.data.error.msg}`);
    return res.data?.result;
  }

  async testConnection() {
    try {
      await this.authenticate();
      const version = await this.rpc('UvmContext.getFullVersion');
      return { success: true, version };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

  async sync() {
    this.log('Starting sync...');
    try {
      await this.authenticate();
      const version = await this.rpc('UvmContext.getFullVersion');

      await prisma.device.upsert({
        where: { id: `untangle-${this.tenantId}` },
        update: {
          name: this.label,
          type: 'firewall',
          isOnline: true,
          lastSeenAt: new Date(),
          rawData: { version },
        },
        create: {
          id: `untangle-${this.tenantId}`,
          tenantId: this.tenantId,
          connectorType: 'UNTANGLE_ETM',
          name: this.label,
          type: 'firewall',
          isOnline: true,
          lastSeenAt: new Date(),
          rawData: { version },
        }
      });

      await prisma.connector.update({
        where: { id: this.id },
        data: { lastSyncAt: new Date(), syncStatus: 'ok' }
      });

      this.log(`Sync complete. Version: ${version}`);
      return { success: true, version };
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

module.exports = UntangleConnector;
