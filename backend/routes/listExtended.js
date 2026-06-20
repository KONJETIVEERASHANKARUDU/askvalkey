import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.del('lst:tasks');
  await client.rpush('lst:tasks', 'alpha', 'beta', 'gamma', 'delta', 'epsilon', 'alpha', 'beta', 'alpha', 'zeta');
  res.json({ ok: true });
});

router.get('/all', async (req, res) => {
  const client = getValkeyClient();
  const items = await client.lrange('lst:tasks', 0, -1);
  const len = await client.llen('lst:tasks');
  res.json({ items, len });
});

// LPOS — find position of element
router.get('/lpos', async (req, res) => {
  const { element = 'alpha', rank = 1, count = 0 } = req.query;
  const client = getValkeyClient();
  try {
    const args = ['lst:tasks', element, 'RANK', parseInt(rank)];
    if (parseInt(count) > 0) args.push('COUNT', parseInt(count));
    const pos = await client.lpos(...args);
    res.json({
      command: `LPOS lst:tasks ${element} RANK ${rank}${count > 0 ? ` COUNT ${count}` : ''}`,
      position: pos,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// LMOVE — atomic move between lists
router.post('/lmove', async (req, res) => {
  const { source = 'lst:tasks', dest = 'lst:processed', srcDir = 'LEFT', dstDir = 'RIGHT' } = req.body;
  const client = getValkeyClient();
  try {
    const val = await client.lmove(source, dest, srcDir, dstDir);
    res.json({ command: `LMOVE ${source} ${dest} ${srcDir} ${dstDir}`, moved: val });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// RPOPLPUSH — legacy atomic pop+push
router.post('/rpoplpush', async (req, res) => {
  const { source = 'lst:tasks', dest = 'lst:backup' } = req.body;
  const client = getValkeyClient();
  try {
    const val = await client.rpoplpush(source, dest);
    res.json({ command: `RPOPLPUSH ${source} ${dest}`, moved: val });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// LMPOP — pop from multiple lists
router.post('/lmpop', async (req, res) => {
  const { keys = ['lst:tasks', 'lst:backup'], direction = 'LEFT', count = 2 } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.lmpop(keys.length, ...keys, direction, 'COUNT', count);
    res.json({ command: `LMPOP ${keys.length} ${keys.join(' ')} ${direction} COUNT ${count}`, result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// LINSERT
router.post('/linsert', async (req, res) => {
  const { pivot = 'beta', value = 'INSERTED', position = 'BEFORE' } = req.body;
  const client = getValkeyClient();
  try {
    const newLen = await client.linsert('lst:tasks', position, pivot, value);
    const items = await client.lrange('lst:tasks', 0, -1);
    res.json({ command: `LINSERT lst:tasks ${position} ${pivot} ${value}`, newLen, items });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
