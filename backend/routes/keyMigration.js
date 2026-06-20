import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.set('mig:user:1', JSON.stringify({ name: 'Alice', role: 'admin' }));
  await client.set('mig:user:2', JSON.stringify({ name: 'Bob', role: 'user' }));
  await client.hset('mig:config', { theme: 'dark', lang: 'en', tz: 'UTC' });
  await client.lpush('mig:queue', 'task1', 'task2', 'task3');
  res.json({ ok: true, keys: ['mig:user:1','mig:user:2','mig:config','mig:queue'] });
});

// DUMP → serialized value
router.get('/dump/:key', async (req, res) => {
  const client = getValkeyClient();
  const key = req.params.key;
  try {
    const dump = await client.dump(key);
    const type = await client.type(key);
    res.json({
      command: `DUMP ${key}`,
      type,
      serializedBytes: dump ? dump.length : 0,
      note: 'RDB-serialized binary blob, usable with RESTORE',
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// COPY source → dest
router.post('/copy', async (req, res) => {
  const { source, destination, replace = false } = req.body;
  const client = getValkeyClient();
  try {
    const args = [source, destination];
    if (replace) args.push('REPLACE');
    const result = await client.copy(...args);
    res.json({ command: `COPY ${source} ${destination}${replace ? ' REPLACE' : ''}`, result: result === 1 ? 'OK' : 'FAILED (key exists)', success: result === 1 });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// List all mig:* keys
router.get('/keys', async (req, res) => {
  const client = getValkeyClient();
  const keys = [];
  let cursor = '0';
  do {
    const [next, batch] = await client.scan(cursor, 'MATCH', 'mig:*', 'COUNT', 100);
    cursor = next;
    keys.push(...batch);
  } while (cursor !== '0');
  const details = await Promise.all(keys.map(async k => {
    const type = await client.type(k);
    const ttl = await client.ttl(k);
    return { key: k, type, ttl };
  }));
  res.json({ keys: details });
});

// DELETE a key
router.delete('/key/:key', async (req, res) => {
  const client = getValkeyClient();
  await client.del(req.params.key);
  res.json({ ok: true, deleted: req.params.key });
});

// RENAME
router.post('/rename', async (req, res) => {
  const { from, to } = req.body;
  const client = getValkeyClient();
  try {
    await client.rename(from, to);
    res.json({ command: `RENAME ${from} ${to}`, ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
