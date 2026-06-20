import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const STREAMS = ['orders', 'events', 'logs', 'payments', 'alerts'];

// POST /api/streams/publish
router.post('/publish', async (req, res) => {
  const { stream = 'events', data } = req.body;
  if (!data || typeof data !== 'object') return res.status(400).json({ error: 'data object required' });
  if (!STREAMS.includes(stream)) return res.status(400).json({ error: `stream must be one of: ${STREAMS.join(', ')}` });

  const v = getValkeyClient();
  const fields = Object.entries(data).flat();
  const id = await v.xadd(`stream:${stream}`, '*', ...fields);

  // Trim to last 200 entries
  await v.xtrim(`stream:${stream}`, 'MAXLEN', '~', 200);

  res.json({ ok: true, stream, id, data });
});

// GET /api/streams/read/:stream?count=20&from=0
router.get('/read/:stream', async (req, res) => {
  const { stream } = req.params;
  if (!STREAMS.includes(stream)) return res.status(400).json({ error: 'invalid stream' });
  const count = Math.min(parseInt(req.query.count) || 20, 100);
  const from = req.query.from || '-';

  const v = getValkeyClient();
  const entries = await v.xrange(`stream:${stream}`, from, '+', 'COUNT', count);
  const messages = entries.map(([id, fields]) => {
    const obj = {};
    for (let i = 0; i < fields.length; i += 2) obj[fields[i]] = fields[i + 1];
    return { id, ...obj };
  });

  const len = await v.xlen(`stream:${stream}`);
  res.json({ stream, messages, total: len });
});

// GET /api/streams/info
router.get('/info', async (req, res) => {
  const v = getValkeyClient();
  const info = await Promise.all(
    STREAMS.map(async (s) => {
      const len = await v.xlen(`stream:${s}`);
      let last = null;
      if (len > 0) {
        const [entry] = await v.xrevrange(`stream:${s}`, '+', '-', 'COUNT', 1);
        if (entry) {
          const [id, fields] = entry;
          const obj = {};
          for (let i = 0; i < fields.length; i += 2) obj[fields[i]] = fields[i + 1];
          last = { id, ...obj };
        }
      }
      return { stream: s, length: len, lastEntry: last };
    })
  );
  res.json(info);
});

// DELETE /api/streams/clear/:stream
router.delete('/clear/:stream', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`stream:${req.params.stream}`);
  res.json({ ok: true });
});

export default router;
