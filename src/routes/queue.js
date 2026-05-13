const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middleware/auth');
const { syncQueue, scheduleAllConnectors, triggerSync } = require('../jobs/syncConnectors');

router.get('/status', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    const [waiting, active, completed, failed, delayed, repeatableJobs] = await Promise.all([
      syncQueue.getWaitingCount(),
      syncQueue.getActiveCount(),
      syncQueue.getCompletedCount(),
      syncQueue.getFailedCount(),
      syncQueue.getDelayedCount(),
      syncQueue.getRepeatableJobs(),
    ]);

    return res.json({
      counts: { waiting, active, completed, failed, delayed },
      scheduled: repeatableJobs.map(j => ({
        key: j.key,
        name: j.name,
        every: j.every,
        next: j.next,
      }))
    });
  } catch (err) {
    console.error('queue status error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/reschedule', authenticate, authorize('SUPER_ADMIN'), async (req, res) => {
  try {
    await scheduleAllConnectors();
    return res.json({ success: true, message: 'All connectors rescheduled' });
  } catch (err) {
    console.error('reschedule error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/trigger/:connectorId', authenticate, authorize('SUPER_ADMIN', 'MSP_ADMIN'), async (req, res) => {
  try {
    await triggerSync(req.params.connectorId);
    return res.json({ success: true, message: 'Sync triggered' });
  } catch (err) {
    console.error('trigger error:', err.message);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
