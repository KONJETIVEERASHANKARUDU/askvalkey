import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const CART_TTL = 3600; // 1 hour

// GET /items — catalog
const CATALOG = {
  p1: { name: 'Valkey T-Shirt', price: 29.99 },
  p2: { name: 'Redis Mug', price: 14.99 },
  p3: { name: 'Mechanical Keyboard', price: 149.99 },
  p4: { name: 'Laptop Stand', price: 49.99 },
  p5: { name: 'USB-C Hub', price: 39.99 },
  p6: { name: 'Noise Headphones', price: 199.99 },
};

router.get('/catalog', (req, res) => res.json({ catalog: CATALOG }));

// POST /add  { userId, productId, qty }  — HSET + EXPIRE
router.post('/add', async (req, res) => {
  const { userId = 'guest', productId, qty = 1 } = req.body;
  if (!CATALOG[productId]) return res.status(400).json({ error: 'unknown product' });
  const v = getValkeyClient();
  const key = `cart:${userId}`;
  const current = parseInt(await v.hget(key, productId) || '0');
  await v.hset(key, productId, current + qty);
  await v.expire(key, CART_TTL);
  res.json({ ok: true, productId, qty: current + qty });
});

// POST /update  { userId, productId, delta }  — HINCRBY
router.post('/update', async (req, res) => {
  const { userId = 'guest', productId, delta } = req.body;
  const v = getValkeyClient();
  const key = `cart:${userId}`;
  const newQty = await v.hincrby(key, productId, delta);
  if (newQty <= 0) {
    await v.hdel(key, productId);
    return res.json({ ok: true, productId, removed: true });
  }
  await v.expire(key, CART_TTL);
  res.json({ ok: true, productId, qty: newQty });
});

// DELETE /remove  { userId, productId }  — HDEL
router.delete('/remove', async (req, res) => {
  const { userId = 'guest', productId } = req.body;
  await getValkeyClient().hdel(`cart:${userId}`, productId);
  res.json({ ok: true });
});

// GET /:userId  — HGETALL + TTL
router.get('/:userId', async (req, res) => {
  const v = getValkeyClient();
  const key = `cart:${req.params.userId}`;
  const [raw, ttl] = await Promise.all([v.hgetall(key), v.ttl(key)]);
  const items = Object.entries(raw || {}).map(([productId, qty]) => ({
    productId,
    qty: parseInt(qty),
    ...CATALOG[productId],
    subtotal: CATALOG[productId] ? CATALOG[productId].price * parseInt(qty) : 0,
  }));
  const total = items.reduce((s, i) => s + i.subtotal, 0);
  res.json({ userId: req.params.userId, items, total: +total.toFixed(2), ttl });
});

// DELETE /clear/:userId  — DEL
router.delete('/clear/:userId', async (req, res) => {
  await getValkeyClient().del(`cart:${req.params.userId}`);
  res.json({ ok: true });
});

export default router;
