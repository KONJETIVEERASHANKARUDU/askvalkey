import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const KEYS = { a: 'card:set:a', b: 'card:set:b', c: 'card:set:c', d: 'card:set:d' };

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.del(...Object.values(KEYS));
    await client.sadd(KEYS.a, 'alice', 'bob', 'charlie', 'dave', 'eve', 'frank');
    await client.sadd(KEYS.b, 'alice', 'bob', 'grace', 'hank', 'ivy');
    await client.sadd(KEYS.c, 'alice', 'charlie', 'ivy', 'jack', 'kate');
    await client.sadd(KEYS.d, '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12');
    res.json({ ok: true, keys: Object.values(KEYS) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/members', async (req, res) => {
  const client = getValkeyClient();
  try {
    const results = await Promise.all(
      Object.entries(KEYS).map(async ([label, key]) => {
        const members = await client.smembers(key);
        const card = await client.scard(key);
        return { label, key, members, card };
      })
    );
    res.json({ sets: results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/sintercard', async (req, res) => {
  const client = getValkeyClient();
  const { keys, limit = 0 } = req.body;
  try {
    const args = [keys.length, ...keys];
    if (Number(limit) > 0) args.push('LIMIT', Number(limit));
    const count = await client.sintercard(...args);
    const members = await client.sinter(...keys);
    const limitStr = Number(limit) > 0 ? ` LIMIT ${limit}` : '';
    res.json({
      command: `SINTERCARD ${keys.length} ${keys.join(' ')}${limitStr}`,
      count, members,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/sscan', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.d, cursor = 0, match = '*', count = 5 } = req.query;
  try {
    const [nextCursor, members] = await client.sscan(key, Number(cursor), 'MATCH', match, 'COUNT', Number(count));
    res.json({
      command: `SSCAN ${key} ${cursor} MATCH ${match} COUNT ${count}`,
      cursor: nextCursor, members, done: nextCursor === '0',
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/scard', async (req, res) => {
  const client = getValkeyClient();
  const { keys: keysParam } = req.query;
  try {
    const ks = keysParam ? keysParam.split(',') : Object.values(KEYS);
    const results = await Promise.all(ks.map(async k => ({ key: k, card: await client.scard(k) })));
    res.json({ command: `SCARD for ${ks.length} keys`, results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
