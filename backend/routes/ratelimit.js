import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Sliding window rate limiter demo
// GET /api/ratelimit/check?key=:key&limit=:limit&window=:window
router.get('/check', async (req, res) => {
  const { key = 'demo_user', limit = 10, window: win = 60 } = req.query;
  const maxReqs = Math.min(parseInt(limit) || 10, 100);
  const windowSec = Math.min(parseInt(win) || 60, 300);

  const v = getValkeyClient();
  const now = Date.now();
  const windowStart = now - windowSec * 1000;
  const rKey = `ratelimit:demo:${key}`;

  // Sliding window log pattern
  const pipe = v.pipeline();
  pipe.zremrangebyscore(rKey, 0, windowStart);
  pipe.zadd(rKey, now, `${now}-${Math.random().toString(36).slice(2, 6)}`);
  pipe.zcount(rKey, windowStart, '+inf');
  pipe.expire(rKey, windowSec);
  const results = await pipe.exec();

  const count = results[2][1];
  const allowed = count <= maxReqs;
  const remaining = Math.max(0, maxReqs - count);

  // Get all timestamps in window for visualization
  const entries = await v.zrangebyscore(rKey, windowStart, '+inf', 'WITHSCORES');
  const timestamps = [];
  for (let i = 1; i < entries.length; i += 2) {
    timestamps.push(parseInt(entries[i]));
  }

  res.json({
    key,
    limit: maxReqs,
    window: windowSec,
    count,
    remaining,
    allowed,
    blocked: !allowed,
    resetIn: windowSec - Math.floor((now - (timestamps[0] || now)) / 1000),
    timestamps: timestamps.slice(-maxReqs),
  });
});

// DELETE /api/ratelimit/reset/:key  — clear a key's window
router.delete('/reset/:key', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`ratelimit:demo:${req.params.key}`);
  res.json({ ok: true });
});

// GET /api/ratelimit/status/:key  — check without incrementing
router.get('/status/:key', async (req, res) => {
  const { limit = 10, window: win = 60 } = req.query;
  const maxReqs = Math.min(parseInt(limit) || 10, 100);
  const windowSec = Math.min(parseInt(win) || 60, 300);

  const v = getValkeyClient();
  const now = Date.now();
  const windowStart = now - windowSec * 1000;
  const rKey = `ratelimit:demo:${req.params.key}`;

  await v.zremrangebyscore(rKey, 0, windowStart);
  const count = await v.zcount(rKey, windowStart, '+inf');
  const entries = await v.zrangebyscore(rKey, windowStart, '+inf', 'WITHSCORES');
  const timestamps = [];
  for (let i = 1; i < entries.length; i += 2) timestamps.push(parseInt(entries[i]));

  res.json({
    key: req.params.key,
    limit: maxReqs,
    window: windowSec,
    count,
    remaining: Math.max(0, maxReqs - count),
    allowed: count < maxReqs,
    timestamps,
  });
});

export default router;
