import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// GET /encoding/:key  — OBJECT ENCODING + IDLETIME + type
router.get('/encoding/:key', async (req, res) => {
  const v = getValkeyClient();
  const key = req.params.key;
  const type = await v.type(key);
  if (type === 'none') return res.status(404).json({ error: 'key not found' });
  let encoding = null, idletime = null, size = null;
  try { encoding = await v.object('ENCODING', key); } catch {}
  try { idletime = await v.object('IDLETIME', key); } catch {}
  try {
    if (type === 'string') size = await v.strlen(key);
    else if (type === 'list') size = await v.llen(key);
    else if (type === 'set') size = await v.scard(key);
    else if (type === 'zset') size = await v.zcard(key);
    else if (type === 'hash') size = await v.hlen(key);
    else if (type === 'stream') size = await v.xlen(key);
  } catch {}
  res.json({ key, type, encoding, idletime, size });
});

// POST /demo  — create keys that showcase different encodings
router.post('/demo', async (req, res) => {
  const v = getValkeyClient();
  const created = [];

  // String: int encoding
  await v.set('enc:int', 12345);
  created.push({ key: 'enc:int', type: 'string', expectedEncoding: 'int', description: 'Small integer → int encoding' });

  // String: embstr
  await v.set('enc:embstr', 'hello valkey');
  created.push({ key: 'enc:embstr', type: 'string', expectedEncoding: 'embstr', description: 'Short string ≤44 bytes → embstr' });

  // String: raw
  await v.set('enc:raw', 'a'.repeat(50));
  created.push({ key: 'enc:raw', type: 'string', expectedEncoding: 'raw', description: 'Long string >44 bytes → raw' });

  // Hash: listpack (small)
  await v.hset('enc:hash:small', 'a', '1', 'b', '2');
  created.push({ key: 'enc:hash:small', type: 'hash', expectedEncoding: 'listpack', description: 'Small hash ≤128 fields → listpack' });

  // Hash: hashtable (large)
  const bigHash = {};
  for (let i = 0; i < 200; i++) bigHash[`field${i}`] = `val${i}`;
  await v.hset('enc:hash:large', bigHash);
  created.push({ key: 'enc:hash:large', type: 'hash', expectedEncoding: 'hashtable', description: 'Large hash >128 fields → hashtable' });

  // List: listpack (small)
  await v.del('enc:list:small');
  for (let i = 0; i < 5; i++) await v.rpush('enc:list:small', `item${i}`);
  created.push({ key: 'enc:list:small', type: 'list', expectedEncoding: 'listpack', description: 'Small list ≤128 items → listpack' });

  // Set: listpack (small integers)
  await v.del('enc:set:small');
  for (let i = 1; i <= 5; i++) await v.sadd('enc:set:small', i);
  created.push({ key: 'enc:set:small', type: 'set', expectedEncoding: 'listpack', description: 'Small int set → listpack/intset' });

  // ZSet: listpack (small)
  await v.del('enc:zset:small');
  for (let i = 0; i < 5; i++) await v.zadd('enc:zset:small', i * 10, `member${i}`);
  created.push({ key: 'enc:zset:small', type: 'zset', expectedEncoding: 'listpack', description: 'Small sorted set → listpack' });

  // ZSet: skiplist (large)
  await v.del('enc:zset:large');
  for (let i = 0; i < 200; i++) await v.zadd('enc:zset:large', i, `member${i}`);
  created.push({ key: 'enc:zset:large', type: 'zset', expectedEncoding: 'skiplist', description: 'Large sorted set >128 → skiplist' });

  res.json({ ok: true, created });
});

// GET /all-demo  — fetch encoding for all demo keys
router.get('/all-demo', async (req, res) => {
  const v = getValkeyClient();
  const [, keys] = await v.scan(0, 'MATCH', 'enc:*', 'COUNT', 50);
  const result = await Promise.all(keys.map(async key => {
    const type = await v.type(key);
    let encoding = null, size = null;
    try { encoding = await v.object('ENCODING', key); } catch {}
    try {
      if (type === 'string') size = await v.strlen(key);
      else if (type === 'list') size = await v.llen(key);
      else if (type === 'set') size = await v.scard(key);
      else if (type === 'zset') size = await v.zcard(key);
      else if (type === 'hash') size = await v.hlen(key);
    } catch {}
    return { key, type, encoding, size };
  }));
  res.json({ keys: result.sort((a, b) => a.key.localeCompare(b.key)) });
});

export default router;
