import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const PRESENCE_KEY = 'presence:online';
const IDLE_TIMEOUT = 30; // seconds

// POST /ping  { userId, room? }  — ZADD score=now
router.post('/ping', async (req, res) => {
  const { userId, room = 'global', activity = 'browsing' } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const v = getValkeyClient();
  const now = Date.now();
  await v.zadd(PRESENCE_KEY, now, userId);
  await v.hset(`presence:meta:${userId}`, 'room', room, 'activity', activity, 'lastSeen', now);
  await v.expire(`presence:meta:${userId}`, IDLE_TIMEOUT * 2);
  res.json({ ok: true, userId, ts: now });
});

// GET /online  — ZREMRANGEBYSCORE to evict + ZRANGE
router.get('/online', async (req, res) => {
  const v = getValkeyClient();
  const cutoff = Date.now() - IDLE_TIMEOUT * 1000;
  // Remove stale users
  await v.zremrangebyscore(PRESENCE_KEY, '-inf', cutoff);
  const raw = await v.zrangebyscore(PRESENCE_KEY, cutoff, '+inf', 'WITHSCORES');
  const users = [];
  for (let i = 0; i < raw.length; i += 2) {
    const uid = raw[i];
    const lastSeen = parseInt(raw[i + 1]);
    const meta = await v.hgetall(`presence:meta:${uid}`) || {};
    users.push({ userId: uid, lastSeen, idleFor: Math.floor((Date.now() - lastSeen) / 1000), ...meta });
  }
  users.sort((a, b) => b.lastSeen - a.lastSeen);
  res.json({ online: users.length, users, cutoffMs: cutoff });
});

// POST /typing  { userId, room }  — typing indicator with 5s TTL
router.post('/typing', async (req, res) => {
  const { userId, room = 'global' } = req.body;
  const v = getValkeyClient();
  await v.setex(`typing:${room}:${userId}`, 5, '1');
  res.json({ ok: true });
});

// GET /typing/:room  — who is typing
router.get('/typing/:room', async (req, res) => {
  const v = getValkeyClient();
  const [, keys] = await v.scan(0, 'MATCH', `typing:${req.params.room}:*`, 'COUNT', 50);
  const typing = keys.map(k => k.split(':').pop());
  res.json({ room: req.params.room, typing });
});

// POST /leave  { userId }
router.post('/leave', async (req, res) => {
  const { userId } = req.body;
  const v = getValkeyClient();
  await Promise.all([
    v.zrem(PRESENCE_KEY, userId),
    v.del(`presence:meta:${userId}`),
  ]);
  res.json({ ok: true });
});

export default router;
