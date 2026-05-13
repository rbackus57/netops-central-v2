const { Queue, Worker, QueueEvents } = require('bullmq');
const prisma = require('../prisma');
const { getConnector } = require('../connectors/registry');

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379,
};

const QUEUE_NAME = 'connector-sync';

// Create queue
const syncQueue = new Queue(QUEUE_NAME, { connection });

// Worker that processes sync jobs
const createWorker = () => {
  const worker = new Worker(QUEUE_NAME, async (job) => {
    const { connectorId } = job.data;
    console.log(`[BullMQ] Processing sync for connector: ${connectorId}`);

    const record = await prisma.connector.findUnique({
      where: { id: connectorId }
    });

    if (!record || !record.isActive) {
      console.log(`[BullMQ] Connector ${connectorId} not found or inactive, skipping`);
      return { skipped: true };
    }

    const connector = getConnector(record);
    const result = await connector.sync();
    console.log(`[BullMQ] Sync complete for ${record.label}:`, result);
    return result;
  }, { connection, concurrency: 3 });

  worker.on('completed', (job, result) => {
    console.log(`[BullMQ] Job ${job.id} completed:`, result);
  });

  worker.on('failed', (job, err) => {
    console.error(`[BullMQ] Job ${job.id} failed:`, err.message);
  });

  return worker;
};

// Schedule all active connectors
const scheduleAllConnectors = async () => {
  console.log('[BullMQ] Scheduling all active connectors...');

  // Remove existing repeatable jobs
  const repeatableJobs = await syncQueue.getRepeatableJobs();
  for (const job of repeatableJobs) {
    await syncQueue.removeRepeatableByKey(job.key);
  }

  const connectors = await prisma.connector.findMany({
    where: { isActive: true }
  });

  for (const connector of connectors) {
    await syncQueue.add(
      `sync-${connector.id}`,
      { connectorId: connector.id },
      {
        repeat: { every: 5 * 60 * 1000 }, // every 5 minutes
        jobId: `sync-${connector.id}`,
      }
    );
    console.log(`[BullMQ] Scheduled sync for: ${connector.label}`);
  }

  console.log(`[BullMQ] Scheduled ${connectors.length} connectors`);
};

// Trigger immediate sync for a single connector
const triggerSync = async (connectorId) => {
  await syncQueue.add(
    `manual-sync-${connectorId}`,
    { connectorId },
    { jobId: `manual-${connectorId}-${Date.now()}` }
  );
  console.log(`[BullMQ] Triggered manual sync for connector: ${connectorId}`);
};

module.exports = { syncQueue, createWorker, scheduleAllConnectors, triggerSync };
