import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.del('zext:scores:a', 'zext:scores:b', 'zext:words');
  await client.zadd('zext:scores:a', 10, 'alice', 20, 'bob', 30, 'charlie', 40, 'dave');
  await client.zadd('zext:scores:b', 15, 'alice', 25, 'eve', 30, 'charlie', 5, 'frank');
  // Lex-sorted set (all score 0 for lex range)
  await client.zadd('zext:words', 0, 'apple', 0, 'banana', 0, 'cherry', 0, 'apricot', 0, 'avocado', 0, 'blueberry', 0, 'coconut', 0, 'date');
  res.json({ ok: true });
});

router.get('/zdiff', async (req, res) => {
  const client = getValkeyClient();
  const diff = await client.zdiff(2, 'zext:scores:a', 'zext:scores:b', 'WITHSCORES');
  res.json({ command: 'ZDIFF 2 zext:scores:a zext:scores:b WITHSCORES', result: diff });
});

router.post('/zdiffstore', async (req, res) => {
  const client = getValkeyClient();
  const count = await client.zdiffstore('zext:result:diff', 2, 'zext:scores:a', 'zext:scores:b');
  const members = await client.zrangebyscore('zext:result:diff', '-inf', '+inf', 'WITHSCORES');
  res.json({ command: 'ZDIFFSTORE zext:result:diff 2 zext:scores:a zext:scores:b', stored: count, members });
});

router.get('/zunion', async (req, res) => {
  const client = getValkeyClient();
  const result = await client.zunion(2, 'zext:scores:a', 'zext:scores:b', 'WITHSCORES');
  res.json({ command: 'ZUNION 2 zext:scores:a zext:scores:b WITHSCORES', result });
});

router.post('/zmpop', async (req, res) => {
  const { count = 2, direction = 'MIN' } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.zmpop(1, 'zext:scores:a', direction, 'COUNT', count);
    res.json({ command: `ZMPOP 1 zext:scores:a ${direction} COUNT ${count}`, result });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/zrangebylex', async (req, res) => {
  const { min = '[a', max = '[az' } = req.query;
  const client = getValkeyClient();
  const result = await client.zrangebylex('zext:words', min, max);
  res.json({ command: `ZRANGEBYLEX zext:words ${min} ${max}`, result, note: 'All members score=0 for lexicographic ordering' });
});

router.get('/zlexcount', async (req, res) => {
  const { min = '[a', max = '[az' } = req.query;
  const client = getValkeyClient();
  const count = await client.zlexcount('zext:words', min, max);
  res.json({ command: `ZLEXCOUNT zext:words ${min} ${max}`, count });
});

export default router;
