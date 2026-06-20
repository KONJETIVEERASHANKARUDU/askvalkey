import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const DEMO_KEYS = ['cpy:src:string', 'cpy:src:hash', 'cpy:src:list', 'cpy:src:set'];

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.set('cpy:src:string', 'Hello COPY!');
    await client.del('cpy:src:hash', 'cpy:src:list', 'cpy:src:set');
    await client.hset('cpy:src:hash', 'name', 'Valkey', 'version', '8.8.0', 'lang', 'C');
    await client.rpush('cpy:src:list', 'item1', 'item2', 'item3');
    await client.sadd('cpy:src:set', 'alpha', 'beta', 'gamma');
    res.json({ ok: true, keys: DEMO_KEYS });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/keys', async (req, res) => {
  const client = getValkeyClient();
  try {
    // Get all cpy: prefixed keys
    const keys = await client.keys('cpy:*');
    const results = await Promise.all(
      keys.map(async key => {
        const type = await client.type(key);
        let value;
        if (type === 'string') value = await client.get(key);
        else if (type === 'hash') value = await client.hgetall(key);
        else if (type === 'list') value = await client.lrange(key, 0, -1);
        else if (type === 'set') value = await client.smembers(key);
        const ttl = await client.ttl(key);
        return { key, type, value, ttl };
      })
    );
    res.json({ keys: results.sort((a, b) => a.key.localeCompare(b.key)) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/copy', async (req, res) => {
  const client = getValkeyClient();
  const { source, dest, replace = false } = req.body;
  try {
    const args = [source, dest];
    if (replace) args.push('REPLACE');
    const result = await client.copy(...args);
    const type = await client.type(dest);
    let value;
    if (type === 'string') value = await client.get(dest);
    else if (type === 'hash') value = await client.hgetall(dest);
    else if (type === 'list') value = await client.lrange(dest, 0, -1);
    else if (type === 'set') value = await client.smembers(dest);
    res.json({
      command: `COPY ${source} ${dest}${replace ? ' REPLACE' : ''}`,
      copied: !!result, dest, type, value,
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.delete('/key', async (req, res) => {
  const client = getValkeyClient();
  const { key } = req.query;
  try {
    if (!key.startsWith('cpy:dst:')) return res.status(400).json({ error: 'Can only delete cpy:dst: keys' });
    await client.del(key);
    res.json({ ok: true, deleted: key });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
