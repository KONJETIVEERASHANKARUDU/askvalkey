import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const DEMO_KEYS = ['drst:name', 'drst:score', 'drst:config', 'drst:tags'];

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.set('drst:name', 'Valkey Hackathon 2026');
    await client.set('drst:score', '9999');
    await client.set('drst:config', JSON.stringify({ theme: 'dark', lang: 'en', tz: 'IST' }));
    await client.set('drst:tags', 'hackathon,valkey,react,nodejs');
    res.json({ ok: true, keys: DEMO_KEYS });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/keys', async (req, res) => {
  const client = getValkeyClient();
  try {
    const results = await Promise.all(
      DEMO_KEYS.map(async key => {
        const value = await client.get(key);
        const ttl = await client.ttl(key);
        return { key, value, ttl };
      })
    );
    res.json({ keys: results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/dump', async (req, res) => {
  const client = getValkeyClient();
  const { key } = req.query;
  try {
    const raw = await client.dump(key);
    if (raw === null) return res.json({ command: `DUMP ${key}`, dump: null, note: 'key does not exist' });
    // raw is a Buffer, encode to base64
    const b64 = Buffer.from(raw, 'binary').toString('base64');
    res.json({ command: `DUMP ${key}`, dump: b64, size: b64.length, key });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/restore', async (req, res) => {
  const client = getValkeyClient();
  const { destKey, ttl = 0, serialized, replace = false } = req.body;
  try {
    const buf = Buffer.from(serialized, 'base64');
    const args = [destKey, ttl, buf];
    if (replace) args.push('REPLACE');
    await client.restore(...args);
    const value = await client.get(destKey);
    const remainTtl = await client.ttl(destKey);
    res.json({
      command: `RESTORE ${destKey} ${ttl} <serialized>${replace ? ' REPLACE' : ''}`,
      ok: true, value, ttl: remainTtl,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
