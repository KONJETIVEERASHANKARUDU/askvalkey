import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';
import crypto from 'crypto';

const router = Router();
const SESSION_TTL = 1800; // 30 minutes

// POST /api/session/login
router.post('/login', async (req, res) => {
  const { userId, role = 'user' } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const v = getValkeyClient();
  const sessionId = crypto.randomBytes(24).toString('hex');
  const sessionKey = `session:${sessionId}`;

  await v.hset(sessionKey, {
    userId,
    role,
    loginAt: Date.now(),
    lastSeen: Date.now(),
    ip: req.ip || '127.0.0.1',
  });
  await v.expire(sessionKey, SESSION_TTL);

  // Track active sessions for user
  await v.sadd(`user:sessions:${userId}`, sessionId);
  await v.expire(`user:sessions:${userId}`, SESSION_TTL);

  res.json({ ok: true, sessionId, userId, role, expiresIn: SESSION_TTL });
});

// GET /api/session/:sessionId  — validate & refresh
router.get('/:sessionId', async (req, res) => {
  const v = getValkeyClient();
  const key = `session:${req.params.sessionId}`;
  const session = await v.hgetall(key);

  if (!session || !session.userId) return res.status(401).json({ error: 'Session expired or invalid' });

  // Sliding window — refresh TTL on access
  await v.hset(key, 'lastSeen', Date.now());
  await v.expire(key, SESSION_TTL);

  const ttl = await v.ttl(key);
  res.json({ valid: true, ...session, ttl });
});

// DELETE /api/session/:sessionId  — logout
router.delete('/:sessionId', async (req, res) => {
  const v = getValkeyClient();
  const key = `session:${req.params.sessionId}`;
  const session = await v.hgetall(key);

  if (session?.userId) {
    await v.srem(`user:sessions:${session.userId}`, req.params.sessionId);
  }
  await v.del(key);
  res.json({ ok: true, loggedOut: req.params.sessionId });
});

// GET /api/session/user/:userId/all  — list all sessions for a user
router.get('/user/:userId/all', async (req, res) => {
  const v = getValkeyClient();
  const sessionIds = await v.smembers(`user:sessions:${req.params.userId}`);
  const sessions = await Promise.all(
    sessionIds.map(async (sid) => {
      const s = await v.hgetall(`session:${sid}`);
      const ttl = await v.ttl(`session:${sid}`);
      return s?.userId ? { sessionId: sid, ttl, ...s } : null;
    })
  );
  res.json(sessions.filter(Boolean));
});

// GET /api/session/all/active  — all active sessions
router.get('/all/active', async (req, res) => {
  const v = getValkeyClient();
  const keys = await v.keys('session:[a-f0-9]*');
  const sessions = await Promise.all(
    keys.map(async (k) => {
      const s = await v.hgetall(k);
      const ttl = await v.ttl(k);
      return s?.userId ? { sessionId: k.replace('session:', ''), ttl, ...s } : null;
    })
  );
  res.json(sessions.filter(Boolean).sort((a, b) => b.lastSeen - a.lastSeen));
});

export default router;
