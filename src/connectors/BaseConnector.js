class BaseConnector {
  constructor(connector) {
    this.id = connector.id;
    this.tenantId = connector.tenantId;
    this.mspId = connector.mspId;
    this.type = connector.type;
    this.label = connector.label;
    this.baseUrl = connector.baseUrl;
    this.credentials = connector.credentials;
  }

  // Override in subclass
  async testConnection() {
    throw new Error(`testConnection() not implemented for ${this.type}`);
  }

  // Override in subclass
  async sync() {
    throw new Error(`sync() not implemented for ${this.type}`);
  }

  log(msg) {
    console.log(`[${this.type}][${this.label}] ${msg}`);
  }

  error(msg) {
    console.error(`[${this.type}][${this.label}] ERROR: ${msg}`);
  }
}

module.exports = BaseConnector;
