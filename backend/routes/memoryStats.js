import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/usage/:key', async (req, res) => {
  const client = getValkeyClient();
  const key = req.params.key;
  try {
    const bytes = await client.memory('USAGE', key);
    const type = await client.type(key);
    const encoding = await client.object('ENCODING', key).catch(() => null);
    res.json({ key, bytes, type, encoding, command: `MEMORY USAGE ${key}` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/doctor', async (req, res) => {
  const client = getValkeyClient();
  try {
    const report = await client.memory('DOCTOR');
    res.json({ command: 'MEMORY DOCTOR', report });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/stats', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.memory('STATS');
    // raw is an array of alternating k/v
    const stats = {};
    for (let i = 0; i < raw.length - 1; i += 2) stats[raw[i]] = raw[i + 1];
    res.json({ command: 'MEMORY STATS', stats });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  // Create demo keys of various types and sizes for MEMORY USAGE comparison
  await client.set('mem:tiny', 'x');
  await client.set('mem:small', 'hello world');
  await client.set('mem:medium', 'x'.repeat(256));
  await client.set('mem:large', 'x'.repeat(4096));
  await client.hset('mem:hash:small', { a: '1', b: '2', c: '3' });
  await client.hset('mem:hash:big', Object.fromEntries(
    Array.from({ length: 50 }, (_, i) => [`field${i}`, 'v'.repeat(20)])
  ));
  await client.lpush('mem:list', ...Array.from({ length: 20 }, (_, i) => `item${i}`));
  await client.sadd('mem:set', ...Array.from({ length: 20 }, (_, i) => `member${i}`));
  res.json({ ok: true, keys: ['mem:tiny','mem:small','mem:medium','mem:large','mem:hash:small','mem:hash:big','mem:list','mem:set'] });
});

router.get('/bulk', async (req, res) => {
  const client = getValkeyClient();
  const keys = ['mem:tiny','mem:small','mem:medium','mem:large','mem:hash:small','mem:hash:big','mem:list','mem:set'];
  const results = await Promise.all(keys.map(async k => {
    const bytes = await client.memory('USAGE', k).catch(() => null);
    const type = await client.type(k);
    const encoding = await client.object('ENCODING', k).catch(() => null);
    return { key: k, bytes, type, encoding };
  }));
  res.json({ keys: results.filter(r => r.bytes !== null) });
});

export default router;
