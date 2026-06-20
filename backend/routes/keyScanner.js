import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// GET /keys?pattern=*&type=any&cursor=0&count=20
router.get('/keys', async (req, res) => {
  const { pattern = '*', cursor = '0', count = '20' } = req.query;
  const v = getValkeyClient();
  const [nextCursor, keys] = await v.scan(cursor, 'MATCH', pattern, 'COUNT', count);
  // get type for each key
  const withTypes = await Promise.all(keys.map(async k => {
    const type = await v.type(k);
    const ttl = await v.ttl(k);
    return { key: k, type, ttl };
  }));
  res.json({ cursor: nextCursor, keys: withTypes, done: nextCursor === '0' });
});

// GET /hscan/:key?pattern=*&cursor=0&count=20
router.get('/hscan/:key', async (req, res) => {
  const { pattern = '*', cursor = '0', count = '20' } = req.query;
  const v = getValkeyClient();
  const [nextCursor, fields] = await v.hscan(req.params.key, cursor, 'MATCH', pattern, 'COUNT', count);
  const pairs = [];
  for (let i = 0; i < fields.length; i += 2) pairs.push({ field: fields[i], value: fields[i + 1] });
  res.json({ key: req.params.key, cursor: nextCursor, fields: pairs });
});

// GET /sscan/:key?pattern=*&cursor=0&count=20
router.get('/sscan/:key', async (req, res) => {
  const { pattern = '*', cursor = '0', count = '20' } = req.query;
  const [nextCursor, members] = await getValkeyClient().sscan(req.params.key, cursor, 'MATCH', pattern, 'COUNT', count);
  res.json({ key: req.params.key, cursor: nextCursor, members });
});

// GET /zscan/:key?pattern=*&cursor=0&count=20
router.get('/zscan/:key', async (req, res) => {
  const { pattern = '*', cursor = '0', count = '20' } = req.query;
  const [nextCursor, items] = await getValkeyClient().zscan(req.params.key, cursor, 'MATCH', pattern, 'COUNT', count);
  const pairs = [];
  for (let i = 0; i < items.length; i += 2) pairs.push({ member: items[i], score: parseFloat(items[i + 1]) });
  res.json({ key: req.params.key, cursor: nextCursor, members: pairs });
});

// GET /keyinfo/:key — type + encoding + ttl + size
router.get('/keyinfo/:key', async (req, res) => {
  const v = getValkeyClient();
  const key = req.params.key;
  const [type, ttl] = await Promise.all([v.type(key), v.ttl(key)]);
  let encoding = null, size = null;
  try { encoding = await v.object('ENCODING', key); } catch {}
  try {
    if (type === 'string') size = await v.strlen(key);
    else if (type === 'list') size = await v.llen(key);
    else if (type === 'set') size = await v.scard(key);
    else if (type === 'zset') size = await v.zcard(key);
    else if (type === 'hash') size = await v.hlen(key);
  } catch {}
  res.json({ key, type, encoding, ttl, size });
});

export default router;
