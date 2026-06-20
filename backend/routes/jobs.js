import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// POST /api/jobs/schedule
router.post('/schedule', async (req, res) => {
  const { type, payload = {}, runAt } = req.body;
  if (!type) return res.status(400).json({ error: 'type required' });

  const scheduleTs = runAt ? Math.min(parseInt(runAt), Date.now() + 86400000) : Date.now() + 5000;
  const jobId = `job_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  const v = getValkeyClient();
  // Store job data
  await v.hset(`job:data:${jobId}`, {
    id: jobId,
    type,
    payload: JSON.stringify(payload),
    status: 'pending',
    scheduledAt: scheduleTs,
    createdAt: Date.now(),
  });
  await v.expire(`job:data:${jobId}`, 86400);

  // Index by run time (score = timestamp)
  await v.zadd('jobs:pending', scheduleTs, jobId);

  res.json({ ok: true, jobId, type, scheduledAt: scheduleTs, runIn: Math.max(0, scheduleTs - Date.now()) });
});

// POST /api/jobs/poll  — simulate worker polling for due jobs
router.post('/poll', async (req, res) => {
  const now = Date.now();
  const v = getValkeyClient();

  // ZRANGEBYSCORE jobs:pending 0 now  — get all due jobs
  const due = await v.zrangebyscore('jobs:pending', 0, now, 'LIMIT', 0, 10);

  const processed = [];
  for (const jobId of due) {
    // Remove from pending set
    await v.zrem('jobs:pending', jobId);
    const data = await v.hgetall(`job:data:${jobId}`);
    if (!data) continue;

    // Mark as done
    await v.hset(`job:data:${jobId}`, { status: 'completed', completedAt: Date.now() });
    await v.zadd('jobs:completed', Date.now(), jobId);
    await v.zremrangebyrank('jobs:completed', 0, -51); // keep last 50

    processed.push({ ...data, payload: JSON.parse(data.payload || '{}'), status: 'completed' });
  }

  // Count pending
  const pending = await v.zcard('jobs:pending');
  res.json({ processed: processed.length, jobs: processed, pending });
});

// GET /api/jobs/list
router.get('/list', async (req, res) => {
  const v = getValkeyClient();
  const now = Date.now();

  const pendingIds = await v.zrangebyscore('jobs:pending', 0, '+inf', 'WITHSCORES');
  const pending = [];
  for (let i = 0; i < pendingIds.length; i += 2) {
    const data = await v.hgetall(`job:data:${pendingIds[i]}`);
    if (data) pending.push({
      ...data,
      payload: JSON.parse(data.payload || '{}'),
      runIn: Math.max(0, parseInt(pendingIds[i + 1]) - now),
    });
  }

  const completedIds = await v.zrevrange('jobs:completed', 0, 19);
  const completed = await Promise.all(
    completedIds.map(async (id) => {
      const d = await v.hgetall(`job:data:${id}`);
      return d ? { ...d, payload: JSON.parse(d.payload || '{}') } : null;
    })
  );

  res.json({ pending: pending.sort((a, b) => a.scheduledAt - b.scheduledAt), completed: completed.filter(Boolean) });
});

// DELETE /api/jobs/clear
router.delete('/clear', async (req, res) => {
  const v = getValkeyClient();
  const ids = await v.zrange('jobs:pending', 0, -1);
  for (const id of ids) await v.del(`job:data:${id}`);
  await v.del('jobs:pending');
  res.json({ ok: true, cleared: ids.length });
});

export default router;
