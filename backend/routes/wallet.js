import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// POST /api/wallet/create
router.post('/create', async (req, res) => {
  const { userId, initialBalance = 1000 } = req.body;
  if (!userId) return res.status(400).json({ error: 'userId required' });
  const v = getValkeyClient();
  const key = `wallet:${userId}`;
  const exists = await v.exists(key);
  if (exists) return res.status(409).json({ error: 'Wallet already exists' });

  await v.hset(key, {
    userId,
    balance: initialBalance,
    currency: 'VC', // Valkey Coins
    created: Date.now(),
  });

  const txId = `tx_${Date.now()}`;
  await v.lpush(`wallet:tx:${userId}`, JSON.stringify({
    id: txId,
    type: 'CREDIT',
    amount: initialBalance,
    description: 'Account opened',
    ts: Date.now(),
    balance: initialBalance,
  }));

  res.json({ ok: true, userId, balance: initialBalance, currency: 'VC' });
});

// GET /api/wallet/:userId
router.get('/:userId', async (req, res) => {
  const v = getValkeyClient();
  const wallet = await v.hgetall(`wallet:${req.params.userId}`);
  if (!wallet || !wallet.userId) return res.status(404).json({ error: 'Wallet not found' });
  const txs = (await v.lrange(`wallet:tx:${req.params.userId}`, 0, 19)).map((t) => JSON.parse(t));
  res.json({ ...wallet, balance: parseFloat(wallet.balance), transactions: txs });
});

// POST /api/wallet/transfer
router.post('/transfer', async (req, res) => {
  const { from, to, amount, description = 'Transfer' } = req.body;
  if (!from || !to || !amount) return res.status(400).json({ error: 'from, to, amount required' });
  const amt = parseFloat(amount);
  if (amt <= 0 || amt > 100000) return res.status(400).json({ error: 'Invalid amount (1-100000)' });

  const v = getValkeyClient();

  // Use Lua script for atomic transfer
  const lua = `
    local fromKey = KEYS[1]
    local toKey = KEYS[2]
    local amount = tonumber(ARGV[1])
    
    local fromBal = tonumber(redis.call('HGET', fromKey, 'balance'))
    if not fromBal then return {err='FROM_NOT_FOUND'} end
    
    local toBal = tonumber(redis.call('HGET', toKey, 'balance'))
    if not toBal then return {err='TO_NOT_FOUND'} end
    
    if fromBal < amount then return {err='INSUFFICIENT_FUNDS'} end
    
    redis.call('HSET', fromKey, 'balance', fromBal - amount)
    redis.call('HSET', toKey, 'balance', toBal + amount)
    return {fromBal - amount, toBal + amount}
  `;

  let result;
  try {
    result = await v.eval(lua, 2, `wallet:${from}`, `wallet:${to}`, amt);
  } catch (e) {
    const msg = e.message || '';
    if (msg.includes('FROM_NOT_FOUND')) return res.status(404).json({ error: 'Source wallet not found' });
    if (msg.includes('TO_NOT_FOUND')) return res.status(404).json({ error: 'Destination wallet not found' });
    if (msg.includes('INSUFFICIENT_FUNDS')) return res.status(400).json({ error: 'Insufficient funds' });
    return res.status(500).json({ error: 'Transfer failed' });
  }

  if (result && result.err) {
    const code = result.err;
    if (code === 'FROM_NOT_FOUND') return res.status(404).json({ error: 'Source wallet not found' });
    if (code === 'TO_NOT_FOUND') return res.status(404).json({ error: 'Destination wallet not found' });
    if (code === 'INSUFFICIENT_FUNDS') return res.status(400).json({ error: 'Insufficient funds' });
  }

  const [newFrom, newTo] = result;
  const ts = Date.now();
  const txId = `tx_${ts}_${Math.random().toString(36).slice(2, 6)}`;

  await v.lpush(`wallet:tx:${from}`, JSON.stringify({
    id: txId, type: 'DEBIT', amount: amt, description, ts, balance: newFrom, counterparty: to,
  }));
  await v.ltrim(`wallet:tx:${from}`, 0, 49);

  await v.lpush(`wallet:tx:${to}`, JSON.stringify({
    id: txId, type: 'CREDIT', amount: amt, description, ts, balance: newTo, counterparty: from,
  }));
  await v.ltrim(`wallet:tx:${to}`, 0, 49);

  res.json({ ok: true, from: { userId: from, balance: newFrom }, to: { userId: to, balance: newTo } });
});

// GET /api/wallet/list/all
router.get('/list/all', async (req, res) => {
  const v = getValkeyClient();
  const allKeys = await v.keys('wallet:*');
  const keys = allKeys.filter((k) => !k.startsWith('wallet:tx:'));
  const wallets = await Promise.all(
    keys.map(async (k) => {
      try {
        const w = await v.hgetall(k);
        return w && w.balance !== undefined ? { ...w, balance: parseFloat(w.balance) } : null;
      } catch {
        return null;
      }
    })
  );
  res.json(wallets.filter(Boolean).sort((a, b) => b.balance - a.balance));
});

export default router;
