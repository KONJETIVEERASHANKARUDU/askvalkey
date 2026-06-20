import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const PRODUCTS = [
  { id: 'sku001', name: 'Valkey T-Shirt',     price: 29.99, stock: 50 },
  { id: 'sku002', name: 'Mechanical Keyboard', price: 149.99, stock: 20 },
  { id: 'sku003', name: 'USB-C Hub',           price: 39.99, stock: 30 },
  { id: 'sku004', name: 'Laptop Stand',        price: 49.99, stock: 15 },
  { id: 'sku005', name: 'Noise Headphones',    price: 199.99, stock: 10 },
];

// POST /seed  — initialize all products in Valkey
router.post('/seed', async (req, res) => {
  const v = getValkeyClient();
  for (const p of PRODUCTS) {
    await v.hset(`inv:${p.id}`, 'name', p.name, 'price', p.price, 'stock', p.stock, 'reserved', 0, 'sold', 0);
  }
  res.json({ ok: true, seeded: PRODUCTS.length });
});

// GET /all  — list all products
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const products = await Promise.all(
    PRODUCTS.map(async ({ id }) => {
      const data = await v.hgetall(`inv:${id}`);
      return data ? { id, ...data, stock: parseInt(data.stock), reserved: parseInt(data.reserved || 0), sold: parseInt(data.sold || 0) } : null;
    })
  );
  res.json({ products: products.filter(Boolean) });
});

// POST /reserve  { sku, qty }  — Lua atomic: check stock >= qty, then HINCRBY -qty
const reserveScript = `
local key = KEYS[1]
local qty = tonumber(ARGV[1])
local stock = tonumber(redis.call('HGET', key, 'stock') or '0')
if stock < qty then
  return {0, stock}
end
redis.call('HINCRBY', key, 'stock', -qty)
redis.call('HINCRBY', key, 'reserved', qty)
return {1, stock - qty}
`;

router.post('/reserve', async (req, res) => {
  const { sku, qty = 1 } = req.body;
  if (!sku) return res.status(400).json({ error: 'sku required' });
  const v = getValkeyClient();
  const result = await v.eval(reserveScript, 1, `inv:${sku}`, qty);
  const [success, remaining] = result;
  if (!success) return res.status(409).json({ error: 'Insufficient stock', remaining });
  res.json({ ok: true, reserved: qty, remaining });
});

// POST /restock  { sku, qty }  — HINCRBY stock + deduct reserved
router.post('/restock', async (req, res) => {
  const { sku, qty = 10 } = req.body;
  if (!sku) return res.status(400).json({ error: 'sku required' });
  const v = getValkeyClient();
  const newStock = await v.hincrby(`inv:${sku}`, 'stock', qty);
  res.json({ ok: true, sku, addedQty: qty, newStock });
});

// POST /fulfill  { sku, qty }  — move reserved → sold
const fulfillScript = `
local key = KEYS[1]
local qty = tonumber(ARGV[1])
local reserved = tonumber(redis.call('HGET', key, 'reserved') or '0')
if reserved < qty then
  return 0
end
redis.call('HINCRBY', key, 'reserved', -qty)
redis.call('HINCRBY', key, 'sold', qty)
return 1
`;

router.post('/fulfill', async (req, res) => {
  const { sku, qty = 1 } = req.body;
  const v = getValkeyClient();
  const ok = await v.eval(fulfillScript, 1, `inv:${sku}`, qty);
  if (!ok) return res.status(409).json({ error: 'Not enough reserved stock' });
  res.json({ ok: true, fulfilled: qty });
});

// GET /:sku
router.get('/:sku', async (req, res) => {
  const data = await getValkeyClient().hgetall(`inv:${req.params.sku}`);
  if (!data) return res.status(404).json({ error: 'not found' });
  res.json({ sku: req.params.sku, ...data, stock: parseInt(data.stock), reserved: parseInt(data.reserved || 0), sold: parseInt(data.sold || 0) });
});

export default router;
