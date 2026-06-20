import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/:sessionId', async (req, res) => {
  const v = getValkeyClient();
  const raw = await v.hget(`conversation:${req.params.sessionId}`, 'messages');
  res.json({ sessionId: req.params.sessionId, messages: raw ? JSON.parse(raw) : [] });
});

router.delete('/:sessionId', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`conversation:${req.params.sessionId}`);
  res.json({ cleared: true });
});

export default router;
