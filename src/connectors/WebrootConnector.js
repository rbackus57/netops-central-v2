const axios = require('axios');
const BaseConnector = require('./BaseConnector');
const prisma = require('../prisma');

class WebrootConnector extends BaseConnector {
  constructor(connector) {
    super(connector);
    this.clientId = connector.credentials?.clientId;
    this.clientSecret = connector.credentials?.clientSecret;
    this.username = connector.credentials?.username;
    this.password = connector.credentials?.password;
    this.siteId = connector.credentials?.siteId;
    this.accessToken = null;
  }

  async authenticate() {
    const params = new URLSearchParams({
      grant_type: 'password',
      username: this.username,
      password: this.password,
      scope: 'Console',
    });
    const res = await axios.post('https://unityapi.webrootcloudav.com/auth/token', params, {
      auth: { username: this.clientId, password: this.clientSecret },
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
    });
    this.accessToken = res.data.access_token;
    return this.accessToken;
  }

  async request(path) {
    if (!this.accessToken) await this.authenticate();
    const res = await axios.get(`https://unityapi.webrootcloudav.com${path}`, {
      headers: { Authorization: `Bearer ${this.accessToken}` }
    });
    return res.data;
  }

  async testConnection() {
  return { success: false, error: 'Webroot Unity API access restricted by OpenText — connector stubbed' };
}

 async sync() {
  this.log('Webroot connector stubbed — Unity API restricted by OpenText');
  await prisma.connector.update({
    where: { id: this.id },
    data: { syncStatus: 'stubbed: OpenText API restriction' }
  });
  return { success: false, error: 'Webroot connector stubbed' };
  }
}

module.exports = WebrootConnector;
