import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';

const router = Router();

const QUEUES = ['tasks', 'emails', 'notifications', 'jobs', 'events'];

// POST /api/queue/push
router.post('/push', async (req, res) => {
  const { queue = 'tasks', message, priority = 'normal' } = req.body;
  if (!message) return res.status(400).json({ error: 'message required' });
  if (!QUEUES.includes(queue)) return res.status(400).json({ error: `queue must be one of: ${QUEUES.join(', ')}` });

  const v = getValkeyClient();
  const item = JSON.stringify({
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    message,
    priority,
    pushedAt: Date.now(),
    status: 'pending',
  });

  // High priority → push to front (LPUSH), normal → push to back (RPUSH)
  const len = priority === 'high'
    ? await v.lpush(`queue:${queue}`, item)
    : await v.rpush(`queue:${queue}`, item);

  // Broadcast
  const pub = getPubClient();
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'queue_push',
    queue,
    messagePreview: message.slice(0, 60),
    queueLength: len,
    priority,
    timestamp: Date.now(),
  }));

  res.json({ ok: true, queue, queueLength: len, item: JSON.parse(item) });
});

// POST /api/queue/pop
router.post('/pop', async (req, res) => {
  const { queue = 'tasks' } = req.body;
  const v = getValkeyClient();
  const raw = await v.lpop(`queue:${queue}`);
  if (!raw) return res.json({ ok: false, empty: true });

  const item = JSON.parse(raw);
  item.status = 'processed';
  item.processedAt = Date.now();
  item.processingMs = item.processedAt - item.pushedAt;

  // Store in processed history (capped list)
  await v.lpush(`queue:${queue}:processed`, JSON.stringify(item));
  await v.ltrim(`queue:${queue}:processed`, 0, 49);

  const pub = getPubClient();
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'queue_pop',
    queue,
    messagePreview: item.message.slice(0, 60),
    processingMs: item.processingMs,
    timestamp: Date.now(),
  }));

  res.json({ ok: true, item });
});

// GET /api/queue/:name — peek at queue contents
router.get('/:name', async (req, res) => {
  const { name } = req.params;
  const v = getValkeyClient();
  const [raw, processedRaw] = await Promise.all([
    v.lrange(`queue:${name}`, 0, 29),
    v.lrange(`queue:${name}:processed`, 0, 9),
  ]);
  res.json({
    queue: name,
    pending: raw.map((r) => JSON.parse(r)),
    processed: processedRaw.map((r) => JSON.parse(r)),
    length: raw.length,
  });
});

// GET /api/queue/all/summary
router.get('/all/summary', async (req, res) => {
  const v = getValkeyClient();
  const summary = await Promise.all(
    QUEUES.map(async (q) => {
      const [len, processedLen] = await Promise.all([
        v.llen(`queue:${q}`),
        v.llen(`queue:${q}:processed`),
      ]);
      return { queue: q, pending: len, processed: processedLen };
    })
  );
  res.json(summary);
});

// DELETE /api/queue/:name/clear
router.delete('/:name/clear', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`queue:${req.params.name}`, `queue:${req.params.name}:processed`);
  res.json({ cleared: req.params.name });
});

export default router;
