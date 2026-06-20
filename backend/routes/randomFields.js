import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const KEYS = { hash: 'rnd:profile', zset: 'rnd:scores', set: 'rnd:tags' };

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.del(KEYS.hash, KEYS.zset, KEYS.set);
    await client.hset(KEYS.hash,
      'name', 'Alice', 'email', 'alice@valkey.io', 'role', 'engineer',
      'team', 'backend', 'city', 'Hyderabad', 'level', 'senior',
      'lang', 'Go', 'hobby', 'gaming', 'score', '9500'
    );
    await client.zadd(KEYS.zset,
      100, 'alice', 200, 'bob', 150, 'charlie', 300, 'dave',
      250, 'eve', 50, 'frank', 175, 'grace', 225, 'hank'
    );
    await client.sadd(KEYS.zset.replace('scores', 'tags'),
      'hackathon', 'valkey', 'react', 'nodejs', 'redis', 'cache', 'realtime', 'oss', 'amazon'
    );
    await client.sadd(KEYS.set,
      'hackathon', 'valkey', 'react', 'nodejs', 'redis', 'cache', 'realtime', 'oss', 'amazon'
    );
    res.json({ ok: true, keys: Object.values(KEYS) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/hrandfield', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.hash, count = 3, withvalues = 'false' } = req.query;
  try {
    let result, command;
    if (withvalues === 'true') {
      result = await client.hrandfield(key, Number(count), 'WITHVALUES');
      command = `HRANDFIELD ${key} ${count} WITHVALUES`;
      // pair up [field, val, field, val] → [{field, val}]
      const pairs = [];
      for (let i = 0; i < result.length - 1; i += 2) pairs.push({ field: result[i], value: result[i + 1] });
      result = pairs;
    } else {
      result = await client.hrandfield(key, Number(count));
      command = `HRANDFIELD ${key} ${count}`;
    }
    res.json({ command, result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/zrandmember', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.zset, count = 3, withscores = 'false' } = req.query;
  try {
    let result, command;
    if (withscores === 'true') {
      result = await client.zrandmember(key, Number(count), 'WITHSCORES');
      command = `ZRANDMEMBER ${key} ${count} WITHSCORES`;
      const pairs = [];
      for (let i = 0; i < result.length - 1; i += 2) pairs.push({ member: result[i], score: result[i + 1] });
      result = pairs;
    } else {
      result = await client.zrandmember(key, Number(count));
      command = `ZRANDMEMBER ${key} ${count}`;
    }
    res.json({ command, result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/srandmember', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.set, count = 3 } = req.query;
  try {
    const result = await client.srandmember(key, Number(count));
    const note = Number(count) < 0 ? 'negative count → duplicates allowed' : 'positive count → no duplicates';
    res.json({ command: `SRANDMEMBER ${key} ${count}`, result, note });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
