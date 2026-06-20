import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/', async (req, res) => {
  const { q } = req.query;
  if (!q || q.trim().length < 3) return res.json({ suggestions: [] });

  const v = getValkeyClient();
  const prefix = q.toLowerCase().trim();
  const raw = await v.zrevrange('leaderboard:questions', 0, 49, 'WITHSCORES');

  const suggestions = [];
  for (let i = 0; i < raw.length; i += 2) {
    const question = raw[i];
    if (question.includes(prefix)) {
      suggestions.push({ question, count: parseInt(raw[i + 1]), cached: true });
      if (suggestions.length >= 5) break;
    }
  }
  res.json({ suggestions });
});

export default router;
