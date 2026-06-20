import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/', async (req, res) => {
  const v = getValkeyClient();
  const raw = await v.zrevrange('leaderboard:questions', 0, 9, 'WITHSCORES');
  const leaderboard = [];
  for (let i = 0; i < raw.length; i += 2) {
    leaderboard.push({ rank: Math.floor(i / 2) + 1, question: raw[i], count: parseInt(raw[i + 1]) });
  }
  res.json({ leaderboard });
});

export default router;
