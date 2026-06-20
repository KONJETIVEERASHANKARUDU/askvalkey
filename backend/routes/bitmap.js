import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// POST /api/bitmap/track  — mark user as active on a given day
// SETBIT user:activity:{date} {userId_hash} 1
router.post('/track', async (req, res) => {
  const { userId, date } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const day = date || new Date().toISOString().slice(0, 10);
  // Map userId string to consistent bit offset (0-9999)
  const offset = Math.abs(userId.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)) % 10000;

  const v = getValkeyClient();
  const key = `bitmap:activity:${day}`;
  const prev = await v.getbit(key, offset);
  await v.setbit(key, offset, 1);
  await v.expire(key, 30 * 86400); // 30 days

  const count = await v.bitcount(key);
  res.json({ ok: true, userId, day, offset, wasAlreadyActive: prev === 1, activeCount: count });
});

// GET /api/bitmap/active/:date
router.get('/active/:date', async (req, res) => {
  const v = getValkeyClient();
  const key = `bitmap:activity:${req.params.date}`;
  const count = await v.bitcount(key);
  res.json({ date: req.params.date, activeUsers: count, key });
});

// POST /api/bitmap/check
router.post('/check', async (req, res) => {
  const { userId, date } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const day = date || new Date().toISOString().slice(0, 10);
  const offset = Math.abs(userId.split('').reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) | 0, 0)) % 10000;

  const v = getValkeyClient();
  const bit = await v.getbit(`bitmap:activity:${day}`, offset);
  res.json({ userId, day, active: bit === 1, offset });
});

// GET /api/bitmap/week  — last 7 days activity counts
router.get('/week', async (req, res) => {
  const v = getValkeyClient();
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    const count = await v.bitcount(`bitmap:activity:${d}`);
    days.push({ date: d, activeUsers: count });
  }
  res.json(days);
});

// POST /api/bitmap/bitop  — BITOP AND/OR two days to find users active on both
router.post('/bitop', async (req, res) => {
  const { op = 'AND', date1, date2 } = req.body;
  if (!date1 || !date2) return res.status(400).json({ error: 'date1 and date2 required' });
  if (!['AND', 'OR', 'XOR'].includes(op.toUpperCase())) return res.status(400).json({ error: 'op must be AND, OR, or XOR' });

  const v = getValkeyClient();
  const destKey = `bitmap:bitop:result:${op}:${date1}:${date2}`;
  await v.bitop(op.toUpperCase(), destKey, `bitmap:activity:${date1}`, `bitmap:activity:${date2}`);
  await v.expire(destKey, 300);
  const count = await v.bitcount(destKey);

  const d1 = await v.bitcount(`bitmap:activity:${date1}`);
  const d2 = await v.bitcount(`bitmap:activity:${date2}`);

  res.json({ op: op.toUpperCase(), date1, date2, result: count, day1Count: d1, day2Count: d2 });
});

export default router;
