import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.del('blk:queue:urgent', 'blk:queue:normal', 'blk:queue:low');
  await client.rpush('blk:queue:urgent', 'task:payment-1', 'task:auth-2');
  await client.rpush('blk:queue:normal', 'task:email-1', 'task:notify-2', 'task:log-3');
  await client.rpush('blk:queue:low', 'task:cleanup-1');
  await client.zadd('blk:priority:queue', 100, 'job:critical', 50, 'job:normal', 10, 'job:low');
  res.json({ ok: true });
});

router.get('/queues', async (req, res) => {
  const client = getValkeyClient();
  const [urgent, normal, low] = await Promise.all([
    client.lrange('blk:queue:urgent', 0, -1),
    client.lrange('blk:queue:normal', 0, -1),
    client.lrange('blk:queue:low', 0, -1),
  ]);
  const pq = await client.zrangebyscore('blk:priority:queue', '-inf', '+inf', 'WITHSCORES');
  res.json({ queues: { urgent, normal, low }, priorityQueue: pq });
});

// BLPOP with short timeout (non-blocking for demo)
router.post('/blpop', async (req, res) => {
  const { queues = ['blk:queue:urgent', 'blk:queue:normal', 'blk:queue:low'], timeout = 1 } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.blpop(...queues, timeout);
    if (!result) return res.json({ command: `BLPOP ${queues.join(' ')} ${timeout}`, result: null, note: 'Timeout — no items in any queue' });
    res.json({ command: `BLPOP ${queues.join(' ')} ${timeout}`, queue: result[0], value: result[1] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// BRPOP
router.post('/brpop', async (req, res) => {
  const { queue = 'blk:queue:low', timeout = 1 } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.brpop(queue, timeout);
    if (!result) return res.json({ command: `BRPOP ${queue} ${timeout}`, result: null, note: 'Timeout — queue empty' });
    res.json({ command: `BRPOP ${queue} ${timeout}`, queue: result[0], value: result[1] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// BZPOPMIN
router.post('/bzpopmin', async (req, res) => {
  const { key = 'blk:priority:queue', timeout = 1 } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.bzpopmin(key, timeout);
    if (!result) return res.json({ command: `BZPOPMIN ${key} ${timeout}`, result: null, note: 'Timeout — sorted set empty' });
    res.json({ command: `BZPOPMIN ${key} ${timeout}`, key: result[0], member: result[1], score: result[2] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// LMOVE (non-blocking)
router.post('/lmove', async (req, res) => {
  const { source = 'blk:queue:normal', dest = 'blk:queue:urgent', srcDir = 'LEFT', dstDir = 'RIGHT' } = req.body;
  const client = getValkeyClient();
  try {
    const val = await client.lmove(source, dest, srcDir, dstDir);
    res.json({ command: `LMOVE ${source} ${dest} ${srcDir} ${dstDir}`, moved: val });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
