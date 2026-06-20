import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

async function ensureSeed(client) {
  await client.sadd('rand:set', 'apple','banana','cherry','date','elderberry','fig','grape','honeydew','kiwi','lemon');
  await client.zadd('rand:zset', 10,'gold', 20,'silver', 30,'bronze', 5,'platinum', 15,'diamond', 25,'emerald');
  await client.hset('rand:hash', { color:'red', size:'large', weight:'heavy', material:'wood', shape:'round', texture:'smooth', origin:'Asia', price:'99', stock:'42', sku:'AB-001' });
  const keys = ['rand:set','rand:zset','rand:hash'];
  for (const k of keys) {
    if (!(await client.exists(k.replace('rand:', 'rand:extra:')))) {
      await client.set('rand:str:a', 'alpha');
      await client.set('rand:str:b', 'beta');
    }
  }
}

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await ensureSeed(client);
  res.json({ ok: true });
});

router.get('/srandmember', async (req, res) => {
  const client = getValkeyClient();
  const count = parseInt(req.query.count || '3');
  await ensureSeed(client);
  const members = await client.srandmember('rand:set', count);
  res.json({ command: `SRANDMEMBER rand:set ${count}`, result: members, note: count > 0 ? 'Unique members' : 'May repeat (negative count)' });
});

router.get('/zrandmember', async (req, res) => {
  const client = getValkeyClient();
  const count = parseInt(req.query.count || '3');
  const withscores = req.query.withscores === '1';
  await ensureSeed(client);
  let result;
  if (withscores) {
    result = await client.zrandmember('rand:zset', count, 'WITHSCORES');
  } else {
    result = await client.zrandmember('rand:zset', count);
  }
  res.json({ command: `ZRANDMEMBER rand:zset ${count}${withscores ? ' WITHSCORES' : ''}`, result });
});

router.get('/hrandfield', async (req, res) => {
  const client = getValkeyClient();
  const count = parseInt(req.query.count || '3');
  const withvalues = req.query.withvalues === '1';
  await ensureSeed(client);
  let result;
  if (withvalues) {
    result = await client.hrandfield('rand:hash', count, 'WITHVALUES');
  } else {
    result = await client.hrandfield('rand:hash', count);
  }
  res.json({ command: `HRANDFIELD rand:hash ${count}${withvalues ? ' WITHVALUES' : ''}`, result });
});

router.get('/randomkey', async (req, res) => {
  const client = getValkeyClient();
  const key = await client.randomkey();
  const type = key ? await client.type(key) : null;
  res.json({ command: 'RANDOMKEY', result: key, type });
});

export default router;
