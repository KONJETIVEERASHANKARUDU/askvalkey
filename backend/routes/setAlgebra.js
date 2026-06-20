import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  await client.del('salg:backend', 'salg:frontend', 'salg:devops', 'salg:mobile');
  await client.sadd('salg:backend', 'alice', 'bob', 'charlie', 'dave', 'eve');
  await client.sadd('salg:frontend', 'alice', 'frank', 'bob', 'grace');
  await client.sadd('salg:devops', 'charlie', 'dave', 'heidi', 'ivan');
  await client.sadd('salg:mobile', 'eve', 'frank', 'jack', 'alice');
  res.json({ ok: true, sets: ['salg:backend', 'salg:frontend', 'salg:devops', 'salg:mobile'] });
});

router.get('/members', async (req, res) => {
  const client = getValkeyClient();
  const sets = ['salg:backend', 'salg:frontend', 'salg:devops', 'salg:mobile'];
  const members = await Promise.all(sets.map(s => client.smembers(s)));
  res.json({ sets: Object.fromEntries(sets.map((s, i) => [s.replace('salg:', ''), members[i]])) });
});

router.get('/sdiff', async (req, res) => {
  const { sets = 'salg:backend,salg:frontend' } = req.query;
  const keys = sets.split(',');
  const client = getValkeyClient();
  const diff = await client.sdiff(...keys);
  res.json({ command: `SDIFF ${keys.join(' ')}`, result: diff, meaning: `Members in ${keys[0]} but NOT in others` });
});

router.post('/sdiffstore', async (req, res) => {
  const { dest = 'salg:result:diff', sets = ['salg:backend', 'salg:frontend'] } = req.body;
  const client = getValkeyClient();
  const count = await client.sdiffstore(dest, ...sets);
  const members = await client.smembers(dest);
  res.json({ command: `SDIFFSTORE ${dest} ${sets.join(' ')}`, stored: count, members });
});

router.post('/sinterstore', async (req, res) => {
  const { dest = 'salg:result:inter', sets = ['salg:backend', 'salg:frontend'] } = req.body;
  const client = getValkeyClient();
  const count = await client.sinterstore(dest, ...sets);
  const members = await client.smembers(dest);
  res.json({ command: `SINTERSTORE ${dest} ${sets.join(' ')}`, stored: count, members });
});

router.post('/sunionstore', async (req, res) => {
  const { dest = 'salg:result:union', sets = ['salg:backend', 'salg:frontend'] } = req.body;
  const client = getValkeyClient();
  const count = await client.sunionstore(dest, ...sets);
  const members = await client.smembers(dest);
  res.json({ command: `SUNIONSTORE ${dest} ${sets.join(' ')}`, stored: count, members });
});

router.post('/smove', async (req, res) => {
  const { source = 'salg:backend', dest = 'salg:frontend', member = 'eve' } = req.body;
  const client = getValkeyClient();
  const result = await client.smove(source, dest, member);
  res.json({ command: `SMOVE ${source} ${dest} ${member}`, moved: result === 1, result });
});

export default router;
