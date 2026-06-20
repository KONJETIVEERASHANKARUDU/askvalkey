import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.set('atomic:counter', '100');
  await client.set('atomic:price', '9.99');
  await client.set('atomic:greeting', 'Hello');
  res.json({ ok: true });
});

router.get('/all', async (req, res) => {
  const client = getValkeyClient();
  const keys = ['atomic:counter', 'atomic:price', 'atomic:greeting'];
  const vals = await Promise.all(keys.map(k => client.get(k)));
  res.json({ keys: Object.fromEntries(keys.map((k, i) => [k, vals[i]])) });
});

router.post('/append', async (req, res) => {
  const { key = 'atomic:greeting', value = ', World' } = req.body;
  const client = getValkeyClient();
  const newLen = await client.append(key, value);
  const result = await client.get(key);
  res.json({ command: `APPEND ${key} "${value}"`, newLength: newLen, value: result });
});

router.post('/setrange', async (req, res) => {
  const { key = 'atomic:greeting', offset = 0, value = 'Hey' } = req.body;
  const client = getValkeyClient();
  await client.setrange(key, offset, value);
  const result = await client.get(key);
  res.json({ command: `SETRANGE ${key} ${offset} "${value}"`, result });
});

router.get('/getrange', async (req, res) => {
  const { key = 'atomic:greeting', start = 0, end = 4 } = req.query;
  const client = getValkeyClient();
  const result = await client.getrange(key, start, end);
  res.json({ command: `GETRANGE ${key} ${start} ${end}`, result });
});

router.post('/incrbyfloat', async (req, res) => {
  const { key = 'atomic:price', increment = 0.01 } = req.body;
  const client = getValkeyClient();
  const result = await client.incrbyfloat(key, increment);
  res.json({ command: `INCRBYFLOAT ${key} ${increment}`, result });
});

router.post('/getdel', async (req, res) => {
  const { key } = req.body;
  const client = getValkeyClient();
  const val = await client.get(key);
  if (val !== null) await client.del(key);
  res.json({ command: `GETDEL ${key}`, result: val, note: 'Value returned then key deleted atomically' });
});

router.post('/getex', async (req, res) => {
  const { key = 'atomic:counter', ex = 30 } = req.body;
  const client = getValkeyClient();
  const result = await client.getex(key, 'EX', ex);
  const ttl = await client.ttl(key);
  res.json({ command: `GETEX ${key} EX ${ex}`, result, ttl, note: 'GET + set expiry in one atomic command' });
});

export default router;
