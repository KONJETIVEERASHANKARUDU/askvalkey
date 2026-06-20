import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const DEMO_KEYS = ['exp:short', 'exp:medium', 'exp:long', 'exp:persist', 'exp:ms'];

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    const now = Math.floor(Date.now() / 1000);
    await client.set('exp:short', 'expires soon', 'EX', 30);
    await client.set('exp:medium', 'expires in 5 minutes', 'EX', 300);
    await client.set('exp:long', 'expires in 1 hour', 'EX', 3600);
    await client.set('exp:persist', 'no expiry set');
    await client.set('exp:ms', 'millisecond precision', 'PX', 120000);
    res.json({ ok: true, keys: DEMO_KEYS });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/all', async (req, res) => {
  const client = getValkeyClient();
  try {
    const results = await Promise.all(
      DEMO_KEYS.map(async key => {
        const value = await client.get(key);
        const ttl = await client.ttl(key);
        const pttl = await client.pttl(key);
        let expiretime = null, pexpiretime = null;
        try { expiretime = await client.expiretime(key); } catch {}
        try { pexpiretime = await client.pexpiretime(key); } catch {}
        return { key, value, ttl, pttl, expiretime, pexpiretime };
      })
    );
    res.json({ keys: results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/expireat', async (req, res) => {
  const client = getValkeyClient();
  const { key, timestamp } = req.body;
  try {
    const result = await client.expireat(key, Number(timestamp));
    const ttl = await client.ttl(key);
    res.json({ command: `EXPIREAT ${key} ${timestamp}`, set: !!result, ttl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/pexpireat', async (req, res) => {
  const client = getValkeyClient();
  const { key, pxtimestamp } = req.body;
  try {
    const result = await client.pexpireat(key, Number(pxtimestamp));
    const pttl = await client.pttl(key);
    res.json({ command: `PEXPIREAT ${key} ${pxtimestamp}`, set: !!result, pttl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/persist', async (req, res) => {
  const client = getValkeyClient();
  const { key } = req.body;
  try {
    const result = await client.persist(key);
    const ttl = await client.ttl(key);
    res.json({ command: `PERSIST ${key}`, removed: !!result, ttl });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/expiretime', async (req, res) => {
  const client = getValkeyClient();
  const { key } = req.query;
  try {
    let expiretime = -1, pexpiretime = -1;
    try { expiretime = await client.expiretime(key); } catch {}
    try { pexpiretime = await client.pexpiretime(key); } catch {}
    const ttl = await client.ttl(key);
    const pttl = await client.pttl(key);
    res.json({
      commands: [`EXPIRETIME ${key}`, `PEXPIRETIME ${key}`, `TTL ${key}`, `PTTL ${key}`],
      expiretime, pexpiretime, ttl, pttl,
      expiresAt: expiretime > 0 ? new Date(expiretime * 1000).toISOString() : null,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
