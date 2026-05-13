const TacticalRMMConnector = require('./TacticalRMMConnector');
const UntangleConnector = require('./UntangleConnector');
const WebrootConnector = require('./WebrootConnector');
const AzureBackupConnector = require('./AzureBackupConnector');
const ITFlowConnector = require('./ITFlowConnector');

const REGISTRY = {
  TACTICAL_RMM: TacticalRMMConnector,
  UNTANGLE_ETM: UntangleConnector,
  WEBROOT_MSP: WebrootConnector,
  AZURE_BACKUP: AzureBackupConnector,
  ITFLOW: ITFlowConnector,
};

const getConnector = (connectorRecord) => {
  const ConnectorClass = REGISTRY[connectorRecord.type];
  if (!ConnectorClass) {
    throw new Error(`No connector class found for type: ${connectorRecord.type}`);
  }
  return new ConnectorClass(connectorRecord);
};

const getSupportedTypes = () => Object.keys(REGISTRY);

module.exports = { getConnector, getSupportedTypes };
