import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.delete('/', async (req, res) => {
  const v = getValkeyClient();
  const [cacheKeys, embKeys] = await Promise.all([v.keys('cache:qa:*'), v.keys('embedding:*')]);
  const all = [...cacheKeys, ...embKeys];
  if (all.length > 0) await v.del(...all);
  res.json({ cleared: true, keysDeleted: all.length });
});

export default router;
