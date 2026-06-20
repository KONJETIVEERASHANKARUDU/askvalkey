import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// TTL Management — SET, EXPIRE, PERSIST, TTL, PTTL, EXPIREAT
// LRU eviction simulation — OBJECT IDLETIME, DEBUG OBJECT

// POST /set  { key, value, ttl? }
router.post('/set', async (req, res) => {
  const { key, value, ttl } = req.body;
  if (!key || value === undefined) return res.status(400).json({ error: 'key and value required' });
  const v = getValkeyClient();
  if (ttl) {
    await v.set(`demo:${key}`, value, 'EX', ttl);
  } else {
    await v.set(`demo:${key}`, value);
  }
  const actualTtl = await v.ttl(`demo:${key}`);
  res.json({ ok: true, key: `demo:${key}`, ttl: actualTtl });
});

// POST /expire  { key, seconds }  — EXPIRE
router.post('/expire', async (req, res) => {
  const { key, seconds } = req.body;
  const v = getValkeyClient();
  const ok = await v.expire(`demo:${key}`, seconds);
  const ttl = await v.ttl(`demo:${key}`);
  res.json({ ok: !!ok, key: `demo:${key}`, ttl, command: `EXPIRE demo:${key} ${seconds}` });
});

// POST /persist  { key }  — PERSIST removes TTL
router.post('/persist', async (req, res) => {
  const { key } = req.body;
  const v = getValkeyClient();
  const ok = await v.persist(`demo:${key}`);
  res.json({ ok: !!ok, key: `demo:${key}`, ttl: -1, command: `PERSIST demo:${key}` });
});

// GET /ttl/:key  — TTL + PTTL + TYPE + ENCODING
router.get('/ttl/:key', async (req, res) => {
  const v = getValkeyClient();
  const key = `demo:${req.params.key}`;
  const [ttl, pttl, type, val] = await Promise.all([
    v.ttl(key), v.pttl(key), v.type(key), v.get(key),
  ]);
  let encoding = null, idletime = null;
  try { encoding = await v.object('ENCODING', key); } catch {}
  try { idletime = await v.object('IDLETIME', key); } catch {}
  res.json({ key, ttl, pttl, type, value: val, encoding, idletime });
});

// GET /all  — list all demo keys
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const [, keys] = await v.scan(0, 'MATCH', 'demo:*', 'COUNT', 50);
  const result = await Promise.all(keys.map(async k => {
    const [ttl, type, val] = await Promise.all([v.ttl(k), v.type(k), v.get(k)]);
    return { key: k.replace('demo:', ''), fullKey: k, ttl, type, value: val };
  }));
  res.json({ keys: result.sort((a, b) => a.key.localeCompare(b.key)) });
});

// DELETE /key/:key
router.delete('/key/:key', async (req, res) => {
  await getValkeyClient().del(`demo:${req.params.key}`);
  res.json({ ok: true });
});

// POST /seed  — create a variety of demo keys with different TTLs
router.post('/seed', async (req, res) => {
  const v = getValkeyClient();
  await v.set('demo:session:abc', 'user_data', 'EX', 1800);
  await v.set('demo:cache:weather', '{"temp":28,"city":"Hyderabad"}', 'EX', 300);
  await v.set('demo:token:xyz', 'jwt_refresh_token', 'EX', 86400);
  await v.set('demo:lock:resource1', 'locked', 'EX', 10);
  await v.set('demo:permanent', 'no_expiry');
  await v.set('demo:counter', '42');
  res.json({ ok: true, seeded: 6 });
});

export default router;
