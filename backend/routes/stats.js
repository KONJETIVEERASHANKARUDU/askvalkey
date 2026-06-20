import 'dotenv/config';
import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/', async (req, res) => {
  const v = getValkeyClient();
  const [totalQ, cacheHits, aiCalls, cacheRT, aiRT] = await Promise.all([
    v.get('stats:total_questions'),
    v.get('stats:total_cache_hits'),
    v.get('stats:total_ai_calls'),
    v.get('stats:total_response_time_cache'),
    v.get('stats:total_response_time_ai'),
  ]);

  const total = parseInt(totalQ) || 0;
  const hits = parseInt(cacheHits) || 0;
  const calls = parseInt(aiCalls) || 0;
  const costPerCall = parseFloat(process.env.COST_PER_AI_CALL) || 0.002;

  res.json({
    totalQuestions: total,
    cacheHits: hits,
    aiCalls: calls,
    hitRate: total > 0 ? parseFloat((hits / total * 100).toFixed(1)) : 0,
    costSaved: parseFloat((hits * costPerCall).toFixed(4)),
    avgResponseTime: {
      cache: hits > 0 ? Math.round((parseInt(cacheRT) || 0) / hits) : 0,
      ai: calls > 0 ? Math.round((parseInt(aiRT) || 0) / calls) : 0,
    },
  });
});

export default router;
