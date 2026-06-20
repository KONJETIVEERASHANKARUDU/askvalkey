import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// OBJECT ENCODING — internal encoding (listpack, ziplist, quicklist, skiplist, hashtable, etc.)
router.get('/encoding', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const encoding = await valkey.object('ENCODING', key);
    const type = await valkey.type(key);
    res.json({ ok: true, key, type, encoding });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT REFCOUNT
router.get('/refcount', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const refcount = await valkey.object('REFCOUNT', key);
    res.json({ ok: true, key, refcount: Number(refcount) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT IDLETIME — seconds since last access (LRU policy)
router.get('/idletime', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    const idletime = await valkey.object('IDLETIME', key);
    res.json({ ok: true, key, idletime: Number(idletime), unit: 'seconds' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT FREQ — access frequency (LFU policy)
router.get('/freq', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key } = req.query;
    if (!key) return res.status(400).json({ error: 'key required' });
    try {
      const freq = await valkey.object('FREQ', key);
      res.json({ ok: true, key, freq: Number(freq), note: 'Requires maxmemory-policy lfu-*' });
    } catch (e) {
      res.json({ ok: false, key, error: e.message, note: 'OBJECT FREQ requires LFU eviction policy' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT HELP
router.get('/help', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const help = await valkey.object('HELP');
    res.json({ ok: true, help });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Seed demo keys with varied types and encodings
router.post('/seed', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    // Small int → embstr/int encoding
    await valkey.set('obj:int', '42');
    // Short string → embstr
    await valkey.set('obj:embstr', 'hello');
    // Long string → raw
    await valkey.set('obj:raw', 'a'.repeat(45));
    // Small hash → listpack/ziplist
    await valkey.hset('obj:hash:small', 'a', '1', 'b', '2');
    // Small list → listpack/quicklist
    await valkey.rpush('obj:list:small', 'x', 'y', 'z');
    // Small zset → listpack/ziplist
    await valkey.zadd('obj:zset:small', 1, 'alpha', 2, 'beta', 3, 'gamma');
    // Small set → listpack/intset
    await valkey.sadd('obj:set:ints', '1', '2', '3', '4', '5');

    const keys = ['obj:int','obj:embstr','obj:raw','obj:hash:small','obj:list:small','obj:zset:small','obj:set:ints'];
    const details = await Promise.all(keys.map(async k => {
      const [type, encoding, refcount] = await Promise.all([
        valkey.type(k),
        valkey.object('ENCODING', k),
        valkey.object('REFCOUNT', k),
      ]);
      return { key: k, type, encoding, refcount: Number(refcount) };
    }));

    res.json({ ok: true, details });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Bulk inspect all obj:* keys
router.get('/all', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const keys = await valkey.keys('obj:*');
    if (keys.length === 0) return res.json({ ok: true, objects: [] });

    const objects = await Promise.all(keys.map(async k => {
      try {
        const [type, encoding, refcount, idletime] = await Promise.all([
          valkey.type(k),
          valkey.object('ENCODING', k).catch(() => 'unknown'),
          valkey.object('REFCOUNT', k).catch(() => null),
          valkey.object('IDLETIME', k).catch(() => null),
        ]);
        return { key: k, type, encoding, refcount: Number(refcount), idletime: Number(idletime) };
      } catch {
        return { key: k, error: true };
      }
    }));

    res.json({ ok: true, objects: objects.sort((a, b) => a.key.localeCompare(b.key)) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
