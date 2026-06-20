import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const KEYS = { text: 'sr:text', counter: 'sr:counter', float: 'sr:float', msg: 'sr:msg' };

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.set(KEYS.text, 'Hello, Valkey World!');
    await client.set(KEYS.counter, '100');
    await client.set(KEYS.float, '3.14159');
    await client.set(KEYS.msg, 'AskValkey hackathon demo 2026');
    res.json({ ok: true, keys: Object.values(KEYS) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/values', async (req, res) => {
  const client = getValkeyClient();
  try {
    const vals = await Promise.all(
      Object.entries(KEYS).map(async ([label, key]) => ({ label, key, value: await client.get(key) }))
    );
    res.json({ keys: vals });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/getrange', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.text, start = 0, end = -1 } = req.query;
  try {
    const result = await client.getrange(key, Number(start), Number(end));
    res.json({ command: `GETRANGE ${key} ${start} ${end}`, result });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/setrange', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.text, offset, value } = req.body;
  try {
    const newLen = await client.setrange(key, Number(offset), value);
    const newValue = await client.get(key);
    res.json({ command: `SETRANGE ${key} ${offset} "${value}"`, newLen, newValue });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/getdel', async (req, res) => {
  const client = getValkeyClient();
  const { key } = req.query;
  try {
    const value = await client.getdel(key);
    res.json({ command: `GETDEL ${key}`, value });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/getex', async (req, res) => {
  const client = getValkeyClient();
  const { key, ex, px } = req.query;
  try {
    let value, suffix;
    if (ex) { value = await client.getex(key, 'EX', Number(ex)); suffix = `EX ${ex}`; }
    else if (px) { value = await client.getex(key, 'PX', Number(px)); suffix = `PX ${px}`; }
    else { value = await client.getex(key, 'PERSIST'); suffix = 'PERSIST'; }
    const ttl = await client.pttl(key);
    res.json({ command: `GETEX ${key} ${suffix}`, value, pttl: ttl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/incr', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.counter, by, float } = req.body;
  try {
    let result, command;
    if (float !== undefined) {
      result = await client.incrbyfloat(KEYS.float, Number(float));
      command = `INCRBYFLOAT ${KEYS.float} ${float}`;
    } else if (by !== undefined) {
      result = await client.incrby(key, Number(by));
      command = `INCRBY ${key} ${by}`;
    } else {
      result = await client.incr(key);
      command = `INCR ${key}`;
    }
    res.json({ command, result: String(result) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
