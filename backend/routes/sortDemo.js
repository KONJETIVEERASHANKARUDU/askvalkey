import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();
const KEYS = { numbers: 'srt:numbers', names: 'srt:names', scores: 'srt:scores' };

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.del(KEYS.numbers, KEYS.names, KEYS.scores);
    await client.rpush(KEYS.numbers, '5', '3', '1', '4', '2', '8', '6', '7', '9', '10');
    await client.sadd(KEYS.names, 'charlie', 'alice', 'bob', 'dave', 'eve', 'frank');
    await client.rpush(KEYS.scores, '30', '80', '55', '95', '10', '70', '45');
    res.json({ ok: true, keys: Object.values(KEYS) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/keys', async (req, res) => {
  const client = getValkeyClient();
  try {
    const results = await Promise.all(
      Object.entries(KEYS).map(async ([label, key]) => {
        const type = await client.type(key);
        let members = [];
        if (type === 'list') members = await client.lrange(key, 0, -1);
        else if (type === 'set') members = await client.smembers(key);
        return { label, key, type, members };
      })
    );
    res.json({ keys: results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/sort', async (req, res) => {
  const client = getValkeyClient();
  const { key = KEYS.numbers, order = 'ASC', alpha = false, offset, count, store } = req.body;
  try {
    const args = [key];
    if (alpha) args.push('ALPHA');
    args.push(order);
    if (offset !== undefined && count !== undefined) {
      args.push('LIMIT', Number(offset), Number(count));
    }
    if (store) args.push('STORE', store);

    const result = await client.sort(...args);
    let cmdStr = `SORT ${key}`;
    if (alpha) cmdStr += ' ALPHA';
    cmdStr += ` ${order}`;
    if (offset !== undefined) cmdStr += ` LIMIT ${offset} ${count}`;
    if (store) cmdStr += ` STORE ${store}`;

    res.json({ command: cmdStr, result, stored: store ? result : null });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
