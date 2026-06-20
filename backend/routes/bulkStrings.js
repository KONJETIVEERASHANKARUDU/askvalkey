import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.mset(
    'bulk:user:name', 'Alice',
    'bulk:user:age', '30',
    'bulk:user:city', 'Hyderabad',
    'bulk:product:name', 'Laptop',
    'bulk:product:price', '999.99',
  );
  res.json({ ok: true });
});

router.get('/mget', async (req, res) => {
  const { keys = 'bulk:user:name,bulk:user:age,bulk:user:city,bulk:missing:key' } = req.query;
  const keyArr = keys.split(',');
  const client = getValkeyClient();
  const vals = await client.mget(...keyArr);
  res.json({
    command: `MGET ${keyArr.join(' ')}`,
    result: Object.fromEntries(keyArr.map((k, i) => [k, vals[i]])),
    note: 'Missing keys return null — atomic multi-get in one round-trip',
  });
});

router.post('/mset', async (req, res) => {
  const { pairs = { 'bulk:cfg:theme': 'dark', 'bulk:cfg:lang': 'en', 'bulk:cfg:tz': 'IST' } } = req.body;
  const client = getValkeyClient();
  const flat = Object.entries(pairs).flat();
  await client.mset(...flat);
  res.json({ command: `MSET ${flat.join(' ')}`, ok: true, keysSet: Object.keys(pairs) });
});

router.post('/msetnx', async (req, res) => {
  const { pairs = { 'bulk:nx:a': '1', 'bulk:nx:b': '2', 'bulk:nx:c': '3' } } = req.body;
  const client = getValkeyClient();
  const flat = Object.entries(pairs).flat();
  const result = await client.msetnx(...flat);
  res.json({
    command: `MSETNX ${flat.join(' ')}`,
    result,
    set: result === 1,
    note: result === 1 ? 'All keys set (none existed)' : 'No keys set — at least one already existed (atomic all-or-nothing)',
  });
});

router.get('/strlen', async (req, res) => {
  const { key = 'bulk:user:name' } = req.query;
  const client = getValkeyClient();
  const len = await client.strlen(key);
  const val = await client.get(key);
  res.json({ command: `STRLEN ${key}`, length: len, value: val });
});

export default router;
