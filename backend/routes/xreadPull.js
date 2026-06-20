import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Seed stream data for XREAD demo
router.post('/seed', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    await valkey.del('xrd:events', 'xrd:sensors', 'xrd:logs');

    // Seed 3 streams
    for (let i = 1; i <= 8; i++) {
      await valkey.xadd('xrd:events', '*', 'type', ['click','view','purchase','scroll'][i%4], 'user', `u${i}`, 'ts', Date.now());
      await valkey.xadd('xrd:sensors', '*', 'temp', (20 + i * 0.5).toFixed(1), 'humidity', (60 + i).toString());
    }
    for (let i = 1; i <= 5; i++) {
      await valkey.xadd('xrd:logs', '*', 'level', ['INFO','WARN','ERROR'][i%3], 'msg', `Log entry #${i}`);
    }

    const [evLen, senLen, logLen] = await Promise.all([
      valkey.xlen('xrd:events'),
      valkey.xlen('xrd:sensors'),
      valkey.xlen('xrd:logs'),
    ]);
    res.json({ ok: true, streams: { 'xrd:events': evLen, 'xrd:sensors': senLen, 'xrd:logs': logLen } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// XREAD — read from one or more streams
router.post('/read', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const {
      streams = ['xrd:events'],
      ids = ['0'],
      count = 5,
      block = null,
    } = req.body;

    const args = [];
    if (count) args.push('COUNT', String(count));
    if (block !== null) args.push('BLOCK', String(block));
    args.push('STREAMS');
    streams.forEach(s => args.push(s));
    ids.forEach(id => args.push(id));

    const result = await valkey.call('XREAD', ...args);
    if (!result) return res.json({ ok: true, streams: [], note: 'No new messages' });

    // Parse: [[streamName, [[id, [k,v,...]], ...]], ...]
    const parsed = result.map(([name, entries]) => ({
      stream: name,
      entries: entries.map(([id, fields]) => {
        const data = {};
        for (let i = 0; i < fields.length; i += 2) data[fields[i]] = fields[i + 1];
        return { id, data };
      }),
    }));
    res.json({ ok: true, streams: parsed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// XREAD with $ — only new messages (latest id)
router.post('/read-latest', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { stream = 'xrd:events', count = 5 } = req.body;
    // Get current last ID
    const info = await valkey.xinfo('STREAM', stream);
    // info is array [key, val, ...], find last-entry
    const infoMap = {};
    for (let i = 0; i < info.length; i += 2) infoMap[info[i]] = info[i + 1];

    const lastId = infoMap['last-generated-id'] || '$';
    // Publish a fresh message first so XREAD returns something
    await valkey.xadd(stream, '*', 'type', 'poll', 'ts', Date.now().toString());

    const result = await valkey.call('XREAD', 'COUNT', String(count), 'STREAMS', stream, lastId);
    const parsed = result ? result[0][1].map(([id, fields]) => {
      const data = {};
      for (let i = 0; i < fields.length; i += 2) data[fields[i]] = fields[i + 1];
      return { id, data };
    }) : [];
    res.json({ ok: true, stream, since: lastId, entries: parsed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// XRANGE — read range within a single stream
router.get('/range', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { stream = 'xrd:events', start = '-', end = '+', count = 10 } = req.query;
    const entries = await valkey.xrange(stream, start, end, 'COUNT', String(count));
    const parsed = entries.map(([id, fields]) => {
      const data = {};
      for (let i = 0; i < fields.length; i += 2) data[fields[i]] = fields[i + 1];
      return { id, data };
    });
    res.json({ ok: true, stream, start, end, entries: parsed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// List available streams
router.get('/streams', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const keys = await valkey.keys('xrd:*');
    const streams = await Promise.all(keys.map(async k => ({
      key: k,
      len: await valkey.xlen(k),
    })));
    res.json({ ok: true, streams });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
