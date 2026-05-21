const axios = require('axios');
const BaseConnector = require('./BaseConnector');
const prisma = require('../prisma');

class AzureBackupConnector extends BaseConnector {
  constructor(connector) {
    super(connector);
    this.tenantIdAz = connector.credentials?.azureTenantId;
    this.clientId = connector.credentials?.clientId;
    this.clientSecret = connector.credentials?.clientSecret;
    this.subscriptionId = connector.credentials?.subscriptionId;
    this.resourceGroup = connector.credentials?.resourceGroup;
    this.vaultName = connector.credentials?.vaultName;
    this.accessToken = null;
  }

  async authenticate() {
    const res = await axios.post(
      `https://login.microsoftonline.com/${this.tenantIdAz}/oauth2/v2.0/token`,
      new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.clientId,
        client_secret: this.clientSecret,
        scope: 'https://management.azure.com/.default',
      }),
      { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
    );
    this.accessToken = res.data.access_token;
    return this.accessToken;
  }

  async request(path) {
    if (!this.accessToken) await this.authenticate();
    const res = await axios.get(
      `https://management.azure.com${path}`,
      { headers: { Authorization: `Bearer ${this.accessToken}` } }
    );
    return res.data;
  }

  async testConnection() {
    try {
      await this.authenticate();
      const vault = await this.request(
        `/subscriptions/${this.subscriptionId}/resourceGroups/${this.resourceGroup}/providers/Microsoft.RecoveryServices/vaults/${this.vaultName}?api-version=2023-04-01`
      );
      return { success: true, vaultName: vault.name, location: vault.location };
    } catch (err) {
      return { success: false, error: err.message };
    }
  }

async sync() {
  this.log('Starting sync...');
  try {
    await this.authenticate();

    const jobsData = await this.request(
      `/subscriptions/${this.subscriptionId}/resourceGroups/${this.resourceGroup}/providers/Microsoft.RecoveryServices/vaults/${this.vaultName}/backupJobs?api-version=2023-04-01`
    );

    const jobs = jobsData.value || [];
    let failed = 0;
    let succeeded = 0;
    let inProgress = 0;

    for (const job of jobs.slice(0, 100)) {
      const props = job.properties;
      const status = props?.status;
      const startTime = props?.startTime ? new Date(props.startTime) : null;
      const endTime = props?.endTime ? new Date(props.endTime) : null;
      const durationMinutes = startTime && endTime
        ? Math.round((endTime - startTime) / 1000 / 60)
        : null;

      if (status === 'Failed') failed++;
      else if (status === 'Completed') succeeded++;
      else if (status === 'InProgress') inProgress++;

      // Upsert backup job
      await prisma.backupJob.upsert({
        where: {
          tenantId_connectorType_externalId: {
            tenantId: this.tenantId,
            connectorType: 'AZURE_BACKUP',
            externalId: job.name,
          }
        },
        update: {
          jobName: job.name,
          status,
          entityName: props?.entityFriendlyName,
          backupType: props?.backupType,
          startTime,
          endTime,
          durationMinutes,
          errorMessage: props?.errorDetails?.[0]?.errorMessage || null,
          rawData: job,
        },
        create: {
          tenantId: this.tenantId,
          connectorType: 'AZURE_BACKUP',
          externalId: job.name,
          jobName: job.name,
          status,
          entityName: props?.entityFriendlyName,
          backupType: props?.backupType,
          startTime,
          endTime,
          durationMinutes,
          errorMessage: props?.errorDetails?.[0]?.errorMessage || null,
          rawData: job,
        }
      });

      // Create alert for failed jobs
      if (status === 'Failed') {
        await prisma.alert.upsert({
          where: { id: `azure-${job.name}` },
          update: {
            title: `Backup Failed: ${props?.entityFriendlyName || 'Unknown'}`,
            message: props?.errorDetails?.[0]?.errorMessage || status,
            severity: 'HIGH',
            isResolved: false,
            rawData: job,
          },
          create: {
            id: `azure-${job.name}`,
            tenantId: this.tenantId,
            connectorType: 'AZURE_BACKUP',
            title: `Backup Failed: ${props?.entityFriendlyName || 'Unknown'}`,
            message: props?.errorDetails?.[0]?.errorMessage || status,
            severity: 'HIGH',
            isResolved: false,
            rawData: job,
          }
        });
      }
    }

    await prisma.connector.update({
      where: { id: this.id },
      data: { lastSyncAt: new Date(), syncStatus: 'ok' }
    });

    this.log(`Sync complete. Failed: ${failed}, Succeeded: ${succeeded}, InProgress: ${inProgress}`);
    return { success: true, failed, succeeded, inProgress, total: jobs.length };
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

module.exports = AzureBackupConnector;
