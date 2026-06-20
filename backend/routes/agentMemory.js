import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/:sessionId', async (req, res) => {
  const v = getValkeyClient();
  const key = `agent:memory:${req.params.sessionId}`;
  const [raw, ttl] = await Promise.all([v.hget(key, 'topics'), v.ttl(key)]);
  const topicMap = raw ? JSON.parse(raw) : {};
  const topics = Object.entries(topicMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([t]) => t.charAt(0).toUpperCase() + t.slice(1));
  res.json({ sessionId: req.params.sessionId, topics, expiresIn: ttl > 0 ? ttl : null });
});

export default router;
