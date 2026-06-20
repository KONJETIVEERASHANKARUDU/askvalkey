import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// POST /api/hll/track  — track a unique event (PFADD)
router.post('/track', async (req, res) => {
  const { key, value } = req.body;
  if (!key || !value) return res.status(400).json({ error: 'key and value required' });
  const safeKey = `hll:${key.replace(/[^a-z0-9_:]/gi, '_').slice(0, 60)}`;

  const v = getValkeyClient();
  const changed = await v.pfadd(safeKey, value);
  const count = await v.pfcount(safeKey);
  await v.expire(safeKey, 86400); // 24h TTL

  res.json({ key: safeKey, value, changed: changed === 1, estimatedCount: count });
});

// GET /api/hll/count/:key
router.get('/count/:key', async (req, res) => {
  const v = getValkeyClient();
  const safeKey = `hll:${req.params.key.replace(/[^a-z0-9_:]/gi, '_').slice(0, 60)}`;
  const count = await v.pfcount(safeKey);
  const ttl = await v.ttl(safeKey);
  res.json({ key: safeKey, estimatedCount: count, ttl });
});

// POST /api/hll/merge  — PFMERGE multiple HLLs
router.post('/merge', async (req, res) => {
  const { destKey, sourceKeys } = req.body;
  if (!destKey || !Array.isArray(sourceKeys) || sourceKeys.length === 0)
    return res.status(400).json({ error: 'destKey and sourceKeys[] required' });

  const v = getValkeyClient();
  const dest = `hll:merged:${destKey.replace(/[^a-z0-9_]/gi, '_').slice(0, 40)}`;
  const srcs = sourceKeys.map((k) => `hll:${k.replace(/[^a-z0-9_:]/gi, '_').slice(0, 60)}`);

  await v.pfmerge(dest, ...srcs);
  const count = await v.pfcount(dest);
  await v.expire(dest, 3600);

  res.json({ destKey: dest, mergedFrom: srcs, estimatedCount: count });
});

// GET /api/hll/all  — list all HLL keys with counts
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const keys = await v.keys('hll:*');
  const result = await Promise.all(
    keys.map(async (k) => ({
      key: k,
      estimatedCount: await v.pfcount(k),
      ttl: await v.ttl(k),
    }))
  );
  res.json(result.sort((a, b) => b.estimatedCount - a.estimatedCount));
});

export default router;
