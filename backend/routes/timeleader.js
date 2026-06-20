import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

function getWindowKeys() {
  const now = new Date();
  const pad = n => String(n).padStart(2, '0');
  const hourKey = `leaderboard:hourly:${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}:${pad(now.getHours())}`;
  const dayKey  = `leaderboard:daily:${now.getFullYear()}-${pad(now.getMonth()+1)}-${pad(now.getDate())}`;
  const weekNum  = Math.ceil(now.getDate() / 7);
  const weekKey  = `leaderboard:weekly:${now.getFullYear()}-W${pad(weekNum)}`;
  return { hourKey, dayKey, weekKey };
}

function secondsUntilNextHour() {
  const now = new Date();
  return 3600 - (now.getMinutes() * 60 + now.getSeconds());
}

// POST /score  { player, points, window }  — ZADD + EXPIRE per window
router.post('/score', async (req, res) => {
  const { player, points = 1, window = 'all' } = req.body;
  if (!player) return res.status(400).json({ error: 'player required' });
  const v = getValkeyClient();
  const { hourKey, dayKey, weekKey } = getWindowKeys();

  const targets = [];
  if (window === 'all' || window === 'hourly') targets.push({ key: hourKey, ttl: secondsUntilNextHour() + 60 });
  if (window === 'all' || window === 'daily')  targets.push({ key: dayKey, ttl: 86400 + 3600 });
  if (window === 'all' || window === 'weekly') targets.push({ key: weekKey, ttl: 7 * 86400 + 3600 });
  // All-time: no TTL
  targets.push({ key: 'leaderboard:alltime', ttl: null });

  for (const { key, ttl } of targets) {
    await v.zincrby(key, points, player);
    if (ttl) await v.expire(key, ttl);
  }

  res.json({ ok: true, player, points, windows: targets.map(t => t.key) });
});

// GET /top/:window?limit=10  — ZREVRANGEBYSCORE
router.get('/top/:window', async (req, res) => {
  const { window } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 10, 50);
  const v = getValkeyClient();
  const { hourKey, dayKey, weekKey } = getWindowKeys();

  const keyMap = { hourly: hourKey, daily: dayKey, weekly: weekKey, alltime: 'leaderboard:alltime' };
  const key = keyMap[window];
  if (!key) return res.status(400).json({ error: 'window must be hourly|daily|weekly|alltime' });

  const raw = await v.zrevrangebyscore(key, '+inf', '-inf', 'WITHSCORES', 'LIMIT', 0, limit);
  const board = [];
  for (let i = 0; i < raw.length; i += 2) {
    board.push({ rank: board.length + 1, player: raw[i], score: parseInt(raw[i + 1]) });
  }

  const ttl = await v.ttl(key);
  res.json({ window, key, board, ttl, resetIn: ttl > 0 ? ttl : null });
});

// GET /player/:name  — score across all windows
router.get('/player/:name', async (req, res) => {
  const { name } = req.params;
  const v = getValkeyClient();
  const { hourKey, dayKey, weekKey } = getWindowKeys();
  const [hourly, daily, weekly, alltime] = await Promise.all([
    v.zscore(hourKey, name),
    v.zscore(dayKey, name),
    v.zscore(weekKey, name),
    v.zscore('leaderboard:alltime', name),
  ]);
  res.json({ player: name, scores: { hourly: parseInt(hourly||0), daily: parseInt(daily||0), weekly: parseInt(weekly||0), alltime: parseInt(alltime||0) } });
});

// POST /simulate  — add random scores for demo players
router.post('/simulate', async (req, res) => {
  const players = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank', 'grace', 'hank'];
  const v = getValkeyClient();
  const { hourKey, dayKey, weekKey } = getWindowKeys();
  const keys = [
    { key: hourKey, ttl: secondsUntilNextHour() + 60 },
    { key: dayKey, ttl: 86400 + 3600 },
    { key: weekKey, ttl: 7 * 86400 + 3600 },
    { key: 'leaderboard:alltime', ttl: null },
  ];
  for (const player of players) {
    const pts = Math.floor(Math.random() * 500) + 50;
    for (const { key, ttl } of keys) {
      await v.zincrby(key, pts, player);
      if (ttl) await v.expire(key, ttl);
    }
  }
  res.json({ ok: true, simulated: players.length });
});

export default router;
