import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const DICTIONARIES = {
  valkey: ['valkey', 'valkey cluster', 'valkey streams', 'valkey sorted set', 'valkey hash', 'valkey list', 'valkey set', 'valkey string', 'valkey geo', 'valkey hyperloglog', 'valkey bitmap', 'valkey pubsub', 'valkey lua', 'valkey ttl', 'valkey pipeline'],
  tech: ['react', 'reactjs', 'redis', 'node', 'nodejs', 'express', 'typescript', 'javascript', 'python', 'docker', 'kubernetes', 'aws', 'azure', 'gcp', 'postgresql', 'mongodb', 'elasticsearch', 'kafka', 'rabbitmq', 'nginx'],
};

// POST /api/autocomplete/seed/:dict
router.post('/seed/:dict', async (req, res) => {
  const { dict } = req.params;
  if (!DICTIONARIES[dict]) return res.status(400).json({ error: `dict must be one of: ${Object.keys(DICTIONARIES).join(', ')}` });

  const v = getValkeyClient();
  const key = `autocomplete:${dict}`;
  await v.del(key);

  // Lex-sorted set: score=0, member=word\x00 (null-terminated for ZRANGEBYLEX)
  const pipe = v.pipeline();
  for (const word of DICTIONARIES[dict]) {
    pipe.zadd(key, 0, word);
  }
  await pipe.exec();

  res.json({ ok: true, dict, count: DICTIONARIES[dict].length });
});

// GET /api/autocomplete/suggest?dict=valkey&prefix=va&limit=10
router.get('/suggest', async (req, res) => {
  const { dict = 'valkey', prefix = '', limit = 10 } = req.query;
  const safePrefix = prefix.toLowerCase().slice(0, 50);
  const maxResults = Math.min(parseInt(limit) || 10, 50);

  const v = getValkeyClient();
  const key = `autocomplete:${dict}`;

  // Seed if empty
  const count = await v.zcard(key);
  if (count === 0 && DICTIONARIES[dict]) {
    const pipe = v.pipeline();
    for (const word of DICTIONARIES[dict]) pipe.zadd(key, 0, word);
    await pipe.exec();
  }

  // ZRANGEBYLEX [prefix [prefix\xff  → all words starting with prefix
  const results = safePrefix
    ? await v.zrangebylex(key, `[${safePrefix}`, `[${safePrefix}\xff`, 'LIMIT', 0, maxResults)
    : await v.zrange(key, 0, maxResults - 1);

  res.json({ dict, prefix: safePrefix, suggestions: results, count: results.length });
});

// POST /api/autocomplete/add
router.post('/add', async (req, res) => {
  const { dict = 'valkey', word } = req.body;
  if (!word) return res.status(400).json({ error: 'word required' });
  const safeWord = word.toLowerCase().trim().slice(0, 100);

  const v = getValkeyClient();
  await v.zadd(`autocomplete:${dict}`, 0, safeWord);
  const total = await v.zcard(`autocomplete:${dict}`);
  res.json({ ok: true, word: safeWord, dict, total });
});

// GET /api/autocomplete/stats
router.get('/stats', async (req, res) => {
  const v = getValkeyClient();
  const stats = await Promise.all(
    Object.keys(DICTIONARIES).map(async (dict) => ({
      dict,
      count: await v.zcard(`autocomplete:${dict}`),
    }))
  );
  res.json(stats);
});

export default router;
