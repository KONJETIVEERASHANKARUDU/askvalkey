import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Seed demo keys with varied types
router.post('/seed', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    await valkey.mset(
      'mv:string', 'hello valkey',
      'mv:int', '42',
      'mv:counter', '0'
    );
    await valkey.hset('mv:hash', 'name', 'AskValkey', 'version', '1.0', 'lang', 'JS');
    await valkey.rpush('mv:list', 'alpha', 'beta', 'gamma', 'delta');
    await valkey.sadd('mv:set', 'apple', 'banana', 'cherry');
    await valkey.zadd('mv:zset', 100, 'gold', 200, 'silver', 300, 'bronze');
    await valkey.xadd('mv:stream', '*', 'event', 'seed', 'ts', Date.now().toString());
    res.json({ ok: true, keys: ['mv:string','mv:int','mv:counter','mv:hash','mv:list','mv:set','mv:zset','mv:stream'] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SCAN all mv:* keys with cursor iteration
router.post('/scan', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { cursor = '0', match = 'mv:*', count = 20 } = req.body;
    const [nextCursor, keys] = await valkey.scan(cursor, 'MATCH', match, 'COUNT', String(count));
    const withTypes = await Promise.all(keys.map(async k => ({
      key: k, type: await valkey.type(k)
    })));
    res.json({ ok: true, cursor: nextCursor, keys: withTypes, done: nextCursor === '0' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SCAN full (collect all results)
router.get('/scan-all', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { match = 'mv:*' } = req.query;
    let cursor = '0', allKeys = [];
    do {
      const [next, keys] = await valkey.scan(cursor, 'MATCH', match, 'COUNT', '50');
      allKeys.push(...keys);
      cursor = next;
    } while (cursor !== '0');

    const withMeta = await Promise.all(allKeys.map(async k => {
      const [type, encoding, ttl] = await Promise.all([
        valkey.type(k),
        valkey.object('ENCODING', k).catch(() => 'unknown'),
        valkey.ttl(k),
      ]);
      return { key: k, type, encoding, ttl };
    }));
    res.json({ ok: true, total: withMeta.length, keys: withMeta.sort((a,b) => a.key.localeCompare(b.key)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// TYPE — get type of a key
router.get('/type', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const type = await valkey.type(key);
    const encoding = await valkey.object('ENCODING', key).catch(() => null);
    const ttl = await valkey.ttl(key);
    res.json({ ok: true, key, type, encoding, ttl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT ENCODING for any key
router.get('/encoding', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const encoding = await valkey.object('ENCODING', key);
    res.json({ ok: true, key, encoding });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// MEMORY USAGE — bytes for a key
router.get('/memory-usage', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const bytes = await valkey.memory('USAGE', key);
    res.json({ ok: true, key, bytes: Number(bytes) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT REFCOUNT + IDLETIME for a key
router.get('/object-meta', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const [encoding, refcount, idletime] = await Promise.all([
      valkey.object('ENCODING', key).catch(() => 'unknown'),
      valkey.object('REFCOUNT', key).catch(() => null),
      valkey.object('IDLETIME', key).catch(() => null),
    ]);
    res.json({ ok: true, key, encoding, refcount: Number(refcount), idletime: Number(idletime) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
