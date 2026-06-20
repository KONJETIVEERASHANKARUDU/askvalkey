import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const RESOURCES = ['room_101', 'room_102', 'room_201', 'room_202', 'conference_hall', 'pool', 'gym'];
const LOCK_TTL = 30; // seconds

// POST /api/lock/acquire
router.post('/acquire', async (req, res) => {
  const { resource, clientId, ttl = LOCK_TTL } = req.body;
  if (!resource || !clientId) return res.status(400).json({ error: 'resource and clientId required' });
  if (!RESOURCES.includes(resource)) return res.status(400).json({ error: `Invalid resource. Choose: ${RESOURCES.join(', ')}` });

  const lockTTL = Math.min(parseInt(ttl) || LOCK_TTL, 60);
  const v = getValkeyClient();
  const lockKey = `lock:${resource}`;

  // SET NX PX — atomic "lock if not held"
  const acquired = await v.set(lockKey, clientId, 'EX', lockTTL, 'NX');

  if (acquired === 'OK') {
    // Record lock acquisition in history
    await v.lpush(`lock:history:${resource}`, JSON.stringify({
      event: 'ACQUIRED',
      clientId,
      ts: Date.now(),
      ttl: lockTTL,
    }));
    await v.ltrim(`lock:history:${resource}`, 0, 19);
    return res.json({ ok: true, acquired: true, resource, clientId, ttl: lockTTL });
  }

  // Lock already held — who holds it?
  const holder = await v.get(lockKey);
  const remaining = await v.ttl(lockKey);
  res.json({ ok: false, acquired: false, resource, holder, remaining, clientId });
});

// POST /api/lock/release
router.post('/release', async (req, res) => {
  const { resource, clientId } = req.body;
  if (!resource || !clientId) return res.status(400).json({ error: 'resource and clientId required' });

  const v = getValkeyClient();
  const lockKey = `lock:${resource}`;

  // Lua: only release if WE hold it (atomic check-and-delete)
  const lua = `
    if redis.call('GET', KEYS[1]) == ARGV[1] then
      redis.call('DEL', KEYS[1])
      return 1
    else
      return 0
    end
  `;
  const released = await v.eval(lua, 1, lockKey, clientId);

  if (released === 1) {
    await v.lpush(`lock:history:${resource}`, JSON.stringify({
      event: 'RELEASED',
      clientId,
      ts: Date.now(),
    }));
    await v.ltrim(`lock:history:${resource}`, 0, 19);
    return res.json({ ok: true, released: true, resource });
  }

  const holder = await v.get(lockKey);
  res.json({ ok: false, released: false, resource, reason: holder ? `Held by ${holder}` : 'Lock not found' });
});

// GET /api/lock/status/:resource
router.get('/status/:resource', async (req, res) => {
  const v = getValkeyClient();
  const lockKey = `lock:${req.params.resource}`;
  const holder = await v.get(lockKey);
  const ttl = await v.ttl(lockKey);
  const history = (await v.lrange(`lock:history:${req.params.resource}`, 0, 9)).map((h) => JSON.parse(h));
  res.json({ resource: req.params.resource, locked: !!holder, holder, ttl, history });
});

// GET /api/lock/all
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const statuses = await Promise.all(
    RESOURCES.map(async (resource) => {
      const holder = await v.get(`lock:${resource}`);
      const ttl = await v.ttl(`lock:${resource}`);
      return { resource, locked: !!holder, holder, ttl };
    })
  );
  res.json(statuses);
});

export default router;
