import { Router } from 'express';
import { getValkeyClient, getPubClient, getSubClient } from '../services/valkeyClient.js';

const router = Router();

const ROOMS = ['general', 'valkey', 'hackathon', 'random'];
const MAX_HISTORY = 50;

// POST /api/chat/send
router.post('/send', async (req, res) => {
  const { room = 'general', user, message } = req.body;
  if (!user || !message) return res.status(400).json({ error: 'user and message required' });
  if (!ROOMS.includes(room)) return res.status(400).json({ error: `room must be one of: ${ROOMS.join(', ')}` });
  if (message.length > 300) return res.status(400).json({ error: 'message too long (max 300 chars)' });

  const v = getValkeyClient();
  const pub = getPubClient();

  const msg = {
    id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    user: user.slice(0, 20),
    message: message.slice(0, 300),
    room,
    ts: Date.now(),
  };

  // Store in room history (capped list)
  await v.lpush(`chat:room:${room}`, JSON.stringify(msg));
  await v.ltrim(`chat:room:${room}`, 0, MAX_HISTORY - 1);

  // Update presence (user was seen now)
  await v.hset(`chat:presence:${room}`, user, Date.now());
  await v.expire(`chat:presence:${room}`, 300); // presence expires in 5min

  // Publish to all subscribers
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'chat_message',
    ...msg,
  }));

  res.json({ ok: true, msg });
});

// GET /api/chat/history/:room
router.get('/history/:room', async (req, res) => {
  const { room } = req.params;
  const v = getValkeyClient();
  const raw = await v.lrange(`chat:room:${room}`, 0, MAX_HISTORY - 1);
  const messages = raw.map((r) => JSON.parse(r)).reverse(); // oldest first
  res.json(messages);
});

// POST /api/chat/typing
router.post('/typing', async (req, res) => {
  const { room = 'general', user } = req.body;
  if (!user) return res.status(400).json({ error: 'user required' });

  const pub = getPubClient();
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'chat_typing',
    room,
    user: user.slice(0, 20),
    ts: Date.now(),
  }));
  res.json({ ok: true });
});

// GET /api/chat/presence/:room
router.get('/presence/:room', async (req, res) => {
  const v = getValkeyClient();
  const raw = await v.hgetall(`chat:presence:${req.params.room}`);
  if (!raw) return res.json([]);
  const now = Date.now();
  // Active = seen in last 5 min
  const active = Object.entries(raw)
    .filter(([, ts]) => now - parseInt(ts) < 300000)
    .map(([user]) => user);
  res.json(active);
});

// GET /api/chat/rooms
router.get('/rooms', async (req, res) => {
  const v = getValkeyClient();
  const counts = await Promise.all(
    ROOMS.map(async (room) => ({
      room,
      messages: await v.llen(`chat:room:${room}`),
    }))
  );
  res.json(counts);
});

export default router;
