import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const STREAM = 'xadv:orders';
const GROUP = 'xadv:workers';

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  // Add 20 entries
  for (let i = 0; i < 20; i++) {
    await client.xadd(STREAM, '*', 'orderId', `ORD-${1000 + i}`, 'amount', Math.floor(Math.random() * 500 + 10), 'status', 'pending');
  }
  // Create consumer group
  try {
    await client.xgroup('CREATE', STREAM, GROUP, '0', 'MKSTREAM');
  } catch {}
  res.json({ ok: true, stream: STREAM, group: GROUP });
});

router.get('/xinfo-stream', async (req, res) => {
  const client = getValkeyClient();
  try {
    const info = await client.xinfo('STREAM', STREAM);
    const obj = {};
    for (let i = 0; i < info.length - 1; i += 2) obj[info[i]] = info[i + 1];
    res.json({ command: `XINFO STREAM ${STREAM}`, info: obj });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/xinfo-groups', async (req, res) => {
  const client = getValkeyClient();
  try {
    const groups = await client.xinfo('GROUPS', STREAM);
    const parsed = groups.map(g => {
      const obj = {};
      for (let i = 0; i < g.length - 1; i += 2) obj[g[i]] = g[i + 1];
      return obj;
    });
    res.json({ command: `XINFO GROUPS ${STREAM}`, groups: parsed });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/xinfo-consumers', async (req, res) => {
  const client = getValkeyClient();
  try {
    const consumers = await client.xinfo('CONSUMERS', STREAM, GROUP);
    const parsed = consumers.map(c => {
      const obj = {};
      for (let i = 0; i < c.length - 1; i += 2) obj[c[i]] = c[i + 1];
      return obj;
    });
    res.json({ command: `XINFO CONSUMERS ${STREAM} ${GROUP}`, consumers: parsed });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/xtrim', async (req, res) => {
  const { maxlen = 10, strategy = 'MAXLEN' } = req.body;
  const client = getValkeyClient();
  try {
    const trimmed = await client.xtrim(STREAM, strategy, maxlen);
    const newLen = await client.xlen(STREAM);
    res.json({ command: `XTRIM ${STREAM} ${strategy} ${maxlen}`, trimmed, newLength: newLen });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/xautoclaim', async (req, res) => {
  const { consumer = 'autoclaim-worker', minIdle = 0 } = req.body;
  const client = getValkeyClient();
  try {
    // First consume some messages to create PEL entries
    const msgs = await client.xreadgroup('GROUP', GROUP, 'temp-consumer', 'COUNT', 3, 'STREAMS', STREAM, '>');
    // Now autoclaim them
    const result = await client.xautoclaim(STREAM, GROUP, consumer, minIdle, '0-0', 'COUNT', 3);
    res.json({ command: `XAUTOCLAIM ${STREAM} ${GROUP} ${consumer} ${minIdle} 0-0 COUNT 3`, result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/entries', async (req, res) => {
  const client = getValkeyClient();
  const entries = await client.xrange(STREAM, '-', '+', 'COUNT', 20);
  res.json({ entries, count: entries.length });
});

export default router;
