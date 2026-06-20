import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const WALLETS = ['txn:alice', 'txn:bob', 'txn:charlie', 'txn:dave'];

// MULTI/EXEC transfer
router.post('/transfer', async (req, res) => {
  const { from = 'txn:alice', to = 'txn:bob', amount = 10 } = req.body;
  const client = getValkeyClient();
  try {
    const multi = client.multi();
    multi.decrby(from, amount);
    multi.incrby(to, amount);
    multi.hincrby('txn:log', `${from.replace('txn:','')}→${to.replace('txn:','')}`, 1);
    const results = await multi.exec();
    res.json({
      command: `MULTI\nDECRBY ${from} ${amount}\nINCRBY ${to} ${amount}\nHINCRBY txn:log ...\nEXEC`,
      results,
      from_balance: results[0],
      to_balance: results[1],
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// WATCH demo
router.post('/watch', async (req, res) => {
  const { key = 'txn:watched:counter' } = req.body;
  const client = getValkeyClient();
  try {
    await client.watch(key);
    const current = parseInt((await client.get(key)) || '0');
    const multi = client.multi();
    multi.set(key, current + 1);
    const results = await multi.exec();
    if (results === null) {
      return res.json({ status: 'ABORTED', reason: 'Key modified between WATCH and EXEC', command: `WATCH ${key}\nMULTI\nSET ${key} ${current + 1}\nEXEC → nil` });
    }
    res.json({ status: 'OK', newValue: results[0], command: `WATCH ${key}\nMULTI\nSET ${key} ${current + 1}\nEXEC` });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// DISCARD demo
router.post('/discard', async (req, res) => {
  res.json({
    command: 'MULTI\nSET txn:discard:key "never"\nDISCARD',
    result: 'OK — transaction rolled back, no commands executed',
    explanation: 'DISCARD cancels a queued MULTI block without executing any commands.',
  });
});

// Get wallet balances
router.get('/balances', async (req, res) => {
  const client = getValkeyClient();
  try {
    await Promise.all(WALLETS.map(n => client.setnx(n, '100')));
    const vals = await Promise.all(WALLETS.map(n => client.get(n)));
    const log = (await client.hgetall('txn:log')) || {};
    res.json({
      balances: Object.fromEntries(WALLETS.map((n, i) => [n.replace('txn:', ''), parseInt(vals[i] || '100')])),
      txLog: log,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Reset balances
router.post('/reset', async (req, res) => {
  const client = getValkeyClient();
  const multi = client.multi();
  WALLETS.forEach(n => multi.set(n, 100));
  multi.del('txn:log');
  await multi.exec();
  res.json({ ok: true });
});

export default router;
