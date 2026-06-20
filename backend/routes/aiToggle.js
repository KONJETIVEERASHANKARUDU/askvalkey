import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/', async (req, res) => {
  const v = getValkeyClient();
  const val = await v.get('ai:toggle');
  res.json({ aiEnabled: val !== 'false' });
});

router.post('/', async (req, res) => {
  const v = getValkeyClient();
  const { enabled } = req.body;
  await v.set('ai:toggle', enabled ? 'true' : 'false');
  res.json({ aiEnabled: !!enabled, message: enabled ? 'AI mode activated' : 'Cache-only mode activated' });
});

export default router;
