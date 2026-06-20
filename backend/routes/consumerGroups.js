import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const STREAM = 'cg:orders';
const GROUP = 'processors';
const CONSUMERS = ['worker-1', 'worker-2', 'worker-3'];

// POST /setup — create stream + consumer group
router.post('/setup', async (req, res) => {
  const v = getValkeyClient();
  // seed some messages
  const items = ['Pizza', 'Burger', 'Sushi', 'Tacos', 'Pasta'];
  for (const item of items) {
    await v.xadd(STREAM, '*', 'item', item, 'qty', Math.ceil(Math.random() * 5), 'status', 'pending');
  }
  try {
    await v.xgroup('CREATE', STREAM, GROUP, '0', 'MKSTREAM');
  } catch (e) {
    if (!e.message.includes('BUSYGROUP')) throw e;
  }
  const len = await v.xlen(STREAM);
  res.json({ ok: true, stream: STREAM, group: GROUP, messages: len });
});

// POST /produce — add a new order
router.post('/produce', async (req, res) => {
  const { item = 'Order', qty = 1 } = req.body;
  const v = getValkeyClient();
  const id = await v.xadd(STREAM, '*', 'item', item, 'qty', qty, 'status', 'pending');
  res.json({ ok: true, id, stream: STREAM });
});

// POST /consume — read + process as consumer
router.post('/consume', async (req, res) => {
  const { consumer = 'worker-1', count = 2 } = req.body;
  const v = getValkeyClient();
  try {
    await v.xgroup('CREATE', STREAM, GROUP, '0', 'MKSTREAM');
  } catch {}
  const result = await v.xreadgroup('GROUP', GROUP, consumer, 'COUNT', count, 'STREAMS', STREAM, '>');
  if (!result || !result[0]) return res.json({ consumer, messages: [] });
  const messages = result[0][1].map(([id, fields]) => {
    const obj = {};
    for (let i = 0; i < fields.length; i += 2) obj[fields[i]] = fields[i + 1];
    return { id, ...obj };
  });
  res.json({ consumer, group: GROUP, messages });
});

// POST /ack — acknowledge messages
router.post('/ack', async (req, res) => {
  const { consumer = 'worker-1', ids } = req.body;
  if (!ids?.length) return res.status(400).json({ error: 'ids required' });
  const v = getValkeyClient();
  const count = await v.xack(STREAM, GROUP, ...ids);
  res.json({ ok: true, acknowledged: count, ids });
});

// GET /pending — XPENDING summary
router.get('/pending', async (req, res) => {
  const v = getValkeyClient();
  try {
    const summary = await v.xpending(STREAM, GROUP);
    const details = summary[0] > 0
      ? await v.xpending(STREAM, GROUP, '-', '+', 10)
      : [];
    res.json({ total: summary[0], consumers: summary[3] || [], details });
  } catch {
    res.json({ total: 0, consumers: [], details: [] });
  }
});

// GET /info
router.get('/info', async (req, res) => {
  const v = getValkeyClient();
  try {
    const len = await v.xlen(STREAM);
    let groups = [];
    try { groups = await v.xinfo('GROUPS', STREAM); } catch {}
    res.json({ stream: STREAM, length: len, groups });
  } catch {
    res.json({ stream: STREAM, length: 0, groups: [] });
  }
});

// DELETE /reset
router.delete('/reset', async (req, res) => {
  await getValkeyClient().del(STREAM);
  res.json({ ok: true });
});

export default router;
