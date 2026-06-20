import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Trending with time-decay: score = base_count * decay_factor
// We store raw counts in a hash and compute decay on read
// But also maintain a live sorted set with periodic decay

const TREND_KEY = 'trending:topics';
const COUNT_KEY = 'trending:counts';

// POST /hit  { topic }  — record a mention
router.post('/hit', async (req, res) => {
  const { topic } = req.body;
  if (!topic) return res.status(400).json({ error: 'topic required' });
  const v = getValkeyClient();
  const ts = Date.now();

  // Increment raw count
  await v.hincrby(COUNT_KEY, topic, 1);

  // Add time-weighted score: 1 / (age_hours + 1) * 100
  // Use ZINCRBY — each hit adds 100 points to sorted set
  await v.zincrby(TREND_KEY, 100, topic);
  // Trim to top 20
  await v.zremrangebyrank(TREND_KEY, 0, -21);

  const score = await v.zscore(TREND_KEY, topic);
  const count = await v.hget(COUNT_KEY, topic);
  res.json({ ok: true, topic, score: parseFloat(score), totalHits: parseInt(count) });
});

// POST /decay  — apply time decay (call periodically)
router.post('/decay', async (req, res) => {
  const v = getValkeyClient();
  const all = await v.zrangebyscore(TREND_KEY, '-inf', '+inf', 'WITHSCORES');
  let decayed = 0;
  for (let i = 0; i < all.length; i += 2) {
    const topic = all[i];
    const score = parseFloat(all[i + 1]);
    const newScore = score * 0.85; // 15% decay per application
    if (newScore < 1) {
      await v.zrem(TREND_KEY, topic);
    } else {
      await v.zadd(TREND_KEY, newScore, topic);
    }
    decayed++;
  }
  res.json({ ok: true, topicsDecayed: decayed });
});

// GET /top?limit=10  — ZREVRANGEBYSCORE
router.get('/top', async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit) || 10, 20);
  const v = getValkeyClient();
  const raw = await v.zrevrangebyscore(TREND_KEY, '+inf', '-inf', 'WITHSCORES', 'LIMIT', 0, limit);
  const topics = [];
  for (let i = 0; i < raw.length; i += 2) {
    const count = await v.hget(COUNT_KEY, raw[i]);
    topics.push({ rank: topics.length + 1, topic: raw[i], trendScore: Math.round(parseFloat(raw[i + 1])), hits: parseInt(count || 0) });
  }
  res.json({ topics });
});

// POST /seed  — pre-seed trending topics
router.post('/seed', async (req, res) => {
  const v = getValkeyClient();
  const seed = [
    { topic: '#Valkey', hits: 42 }, { topic: '#Redis', hits: 38 }, { topic: '#BuildBeyondLimits', hits: 35 },
    { topic: '#Hackathon', hits: 30 }, { topic: '#React', hits: 28 }, { topic: '#NodeJS', hits: 22 },
    { topic: '#AI', hits: 20 }, { topic: '#CloudComputing', hits: 18 }, { topic: '#OpenSource', hits: 15 },
    { topic: '#AmazonHYD', hits: 12 },
  ];
  await v.del(TREND_KEY, COUNT_KEY);
  for (const { topic, hits } of seed) {
    await v.zadd(TREND_KEY, hits * 100, topic);
    await v.hset(COUNT_KEY, topic, hits);
  }
  res.json({ ok: true, seeded: seed.length });
});

// DELETE /clear
router.delete('/clear', async (req, res) => {
  await getValkeyClient().del(TREND_KEY, COUNT_KEY);
  res.json({ ok: true });
});

export default router;
