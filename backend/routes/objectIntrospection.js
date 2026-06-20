import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.set('obj:string:int', '42');
  await client.set('obj:string:float', '3.14');
  await client.set('obj:string:embstr', 'hello');
  await client.set('obj:string:raw', 'x'.repeat(45));
  await client.hset('obj:hash:small', { a: '1', b: '2' });
  await client.hset('obj:hash:large', Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`f${i}`, `v${i}`])));
  await client.sadd('obj:set:intset', 1, 2, 3, 4, 5);
  await client.sadd('obj:set:hashtable', 'a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k', 'l', 'm');
  await client.zadd('obj:zset:listpack', 1, 'a', 2, 'b', 3, 'c');
  await client.zadd('obj:zset:skiplist', ...Array.from({ length: 200 }, (_, i) => [i, `member${i}`]).flat());
  res.json({ ok: true });
});

router.get('/all', async (req, res) => {
  const client = getValkeyClient();
  const keys = [
    'obj:string:int', 'obj:string:float', 'obj:string:embstr', 'obj:string:raw',
    'obj:hash:small', 'obj:hash:large',
    'obj:set:intset', 'obj:set:hashtable',
    'obj:zset:listpack', 'obj:zset:skiplist',
  ];
  const results = await Promise.all(keys.map(async k => {
    const [encoding, refcount, idletime, type] = await Promise.all([
      client.object('ENCODING', k).catch(() => null),
      client.object('REFCOUNT', k).catch(() => null),
      client.object('IDLETIME', k).catch(() => null),
      client.type(k),
    ]);
    return { key: k, type, encoding, refcount, idletime };
  }));
  res.json({ keys: results.filter(r => r.encoding) });
});

router.get('/encoding/:key', async (req, res) => {
  const client = getValkeyClient();
  const k = req.params.key;
  try {
    const [encoding, refcount, idletime, type] = await Promise.all([
      client.object('ENCODING', k),
      client.object('REFCOUNT', k).catch(() => null),
      client.object('IDLETIME', k).catch(() => null),
      client.type(k),
    ]);
    res.json({ command: `OBJECT ENCODING ${k}\nOBJECT REFCOUNT ${k}\nOBJECT IDLETIME ${k}`, key: k, type, encoding, refcount, idletime });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/refcount/:key', async (req, res) => {
  const client = getValkeyClient();
  try {
    const refcount = await client.object('REFCOUNT', req.params.key);
    res.json({ command: `OBJECT REFCOUNT ${req.params.key}`, refcount });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
