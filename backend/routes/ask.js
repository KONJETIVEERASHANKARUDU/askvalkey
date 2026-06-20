import 'dotenv/config';
import { Router } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { getValkeyClient } from '../services/valkeyClient.js';
import { searchCache, storeCache, normalizeQuestion } from '../services/cacheService.js';
import { searchBreeth, writeEpisode, composeAnswer } from '../services/breethService.js';

const router = Router();
const RATE_LIMIT_MAX = () => parseInt(process.env.RATE_LIMIT_MAX) || 5;
const RATE_LIMIT_WINDOW = () => parseInt(process.env.RATE_LIMIT_WINDOW) || 60;
const COST_PER_AI_CALL = () => parseFloat(process.env.COST_PER_AI_CALL) || 0.002;

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function checkRateLimit(valkey, sessionId) {
  const minute = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, '');
  const key = `ratelimit:${sessionId}:${minute}`;
  const count = await valkey.incr(key);
  if (count === 1) await valkey.expire(key, RATE_LIMIT_WINDOW());
  if (count > RATE_LIMIT_MAX()) {
    const ttl = await valkey.ttl(key);
    const err = new Error('Rate limit exceeded');
    err.code = 'RATE_LIMITED';
    err.retryAfter = ttl;
    throw err;
  }
  return RATE_LIMIT_MAX() - count;
}

async function updateStats(valkey, isHit, responseTime) {
  const pl = valkey.pipeline();
  pl.incr('stats:total_questions');
  if (isHit) {
    pl.incr('stats:total_cache_hits');
    pl.incrby('stats:total_response_time_cache', Math.round(responseTime));
  } else {
    pl.incr('stats:total_ai_calls');
    pl.incrby('stats:total_response_time_ai', Math.round(responseTime));
  }
  await pl.exec();
}

async function updateLeaderboard(valkey, question) {
  await valkey.zincrby('leaderboard:questions', 1, normalizeQuestion(question));
}

async function storeHistory(valkey, sessionId, message) {
  const key = `conversation:${sessionId}`;
  const raw = await valkey.hget(key, 'messages');
  const messages = raw ? JSON.parse(raw) : [];
  messages.push(message);
  if (messages.length > 50) messages.splice(0, messages.length - 50);
  await valkey.hset(key, 'messages', JSON.stringify(messages));
  await valkey.expire(key, 1800);
}

async function updateAgentMemory(valkey, sessionId, question) {
  const stop = new Set(['what', 'is', 'are', 'how', 'does', 'do', 'the', 'a', 'an', 'in', 'on', 'at', 'to', 'for', 'of', 'and', 'or', 'but', 'me', 'my', 'tell', 'explain', 'describe', 'can', 'you', 'why', 'when', 'where', 'which']);
  const words = question.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 3 && !stop.has(w));
  if (!words.length) return;

  const key = `agent:memory:${sessionId}`;
  const raw = await valkey.hget(key, 'topics');
  const topicMap = raw ? JSON.parse(raw) : {};
  for (const w of words) topicMap[w] = (topicMap[w] || 0) + 1;

  const trimmed = Object.fromEntries(Object.entries(topicMap).sort((a, b) => b[1] - a[1]).slice(0, 10));
  await valkey.hset(key, 'topics', JSON.stringify(trimmed));
  await valkey.expire(key, 86400);
}

async function getStatsSnapshot(valkey) {
  const [totalQ, cacheHits, aiCalls] = await Promise.all([
    valkey.get('stats:total_questions'),
    valkey.get('stats:total_cache_hits'),
    valkey.get('stats:total_ai_calls'),
  ]);
  const total = parseInt(totalQ) || 0;
  const hits = parseInt(cacheHits) || 0;
  const calls = parseInt(aiCalls) || 0;
  return {
    type: 'stats_update',
    totalQuestions: total,
    cacheHits: hits,
    aiCalls: calls,
    hitRate: total > 0 ? parseFloat((hits / total * 100).toFixed(1)) : 0,
    costSaved: parseFloat((hits * COST_PER_AI_CALL()).toFixed(4)),
  };
}

// ─── POST /api/ask ────────────────────────────────────────────────────────────

router.post('/', async (req, res) => {
  const start = Date.now();
  const valkey = getValkeyClient();
  const io = req.app.get('io');
  const pubClient = req.app.get('pubClient');

  const { question, sessionId: rawSid } = req.body;
  const sessionId = rawSid || uuidv4();

  // Validate
  if (!question || typeof question !== 'string' || !question.trim()) {
    return res.status(400).json({ error: 'Validation failed', message: 'Question cannot be empty' });
  }
  if (question.length > 500) {
    return res.status(400).json({ error: 'Validation failed', message: 'Question cannot exceed 500 characters' });
  }

  const aiDisabled =
    req.headers['x-ai-disabled'] === 'true' ||
    (await valkey.get('ai:toggle')) === 'false';

  // Store user message in history
  await storeHistory(valkey, sessionId, { role: 'user', content: question.trim(), timestamp: Date.now() });

  // Publish question event
  await pubClient.publish('askvalkey:events', JSON.stringify({ type: 'question', question: question.trim(), sessionId, timestamp: Date.now() }));

  try {
    // ── Step 1: Semantic cache check ──────────────────────────────────────────
    const cached = await searchCache(question);

    if (cached) {
      const responseTime = Date.now() - start;
      await updateStats(valkey, true, responseTime);
      await updateLeaderboard(valkey, question);
      await storeHistory(valkey, sessionId, { role: 'assistant', content: cached.answer, source: 'cache', responseTime, similarity: cached.similarity, ttl: cached.ttl, timestamp: Date.now() });
      await updateAgentMemory(valkey, sessionId, question);

      await pubClient.publish('askvalkey:events', JSON.stringify({ type: 'cache_hit', question: question.trim(), source: 'cache', responseTime, similarity: cached.similarity, timestamp: Date.now() }));
      await pubClient.publish('askvalkey:events', JSON.stringify(await getStatsSnapshot(valkey)));

      return res.json({ answer: cached.answer, source: 'cache', responseTime, similarity: parseFloat(cached.similarity.toFixed(4)), ttl: cached.ttl, cacheKey: cached.cacheKey, sessionId });
    }

    // ── Step 2: AI disabled (cache-only mode) ─────────────────────────────────
    if (aiDisabled) {
      return res.status(503).json({ error: 'No cached answer', message: 'Cache-only mode is active. No cached answer found for this question.' });
    }

    // ── Step 3: Rate limit ────────────────────────────────────────────────────
    let remaining;
    try {
      remaining = await checkRateLimit(valkey, sessionId);
    } catch (err) {
      if (err.code === 'RATE_LIMITED') {
        await pubClient.publish('askvalkey:events', JSON.stringify({ type: 'rate_limited', sessionId, retryAfter: err.retryAfter, timestamp: Date.now() }));
        return res.status(429).json({ error: 'Rate limit exceeded', retryAfter: err.retryAfter, message: `You can ask ${RATE_LIMIT_MAX()} AI questions per minute. Try again in ${err.retryAfter} seconds.` });
      }
      throw err;
    }

    // Emit typing indicator
    io.emit('typing', { sessionId });

    // ── Step 4: Search Breeth memory ──────────────────────────────────────────
    const breethResult = await searchBreeth(question, 8);
    const answer = composeAnswer(question, breethResult.edges || []);
    const responseTime = Date.now() - start;

    // ── Step 5: Store in Valkey cache ─────────────────────────────────────────
    await storeCache(question, answer, 'breeth');

    // ── Step 6: Write episode back to Breeth memory ───────────────────────────
    writeEpisode(`Q: "${question.trim()}" A: "${answer}"`, false).catch((e) => console.error('[Breeth] Write failed:', e.message));

    // ── Step 7: Update stats, leaderboard, history, agent memory ──────────────
    await updateStats(valkey, false, responseTime);
    await updateLeaderboard(valkey, question);
    await storeHistory(valkey, sessionId, { role: 'assistant', content: answer, source: 'ai', responseTime, similarity: null, ttl: null, timestamp: Date.now() });
    await updateAgentMemory(valkey, sessionId, question);

    // ── Step 8: Broadcast events ──────────────────────────────────────────────
    await pubClient.publish('askvalkey:events', JSON.stringify({ type: 'answer', question: question.trim(), source: 'ai', responseTime, timestamp: Date.now() }));
    await pubClient.publish('askvalkey:events', JSON.stringify(await getStatsSnapshot(valkey)));

    return res.json({ answer, source: 'ai', responseTime, similarity: null, ttl: null, cacheKey: null, remaining, sessionId });

  } catch (err) {
    console.error('[Ask] Error:', err.message);
    if (err.response?.status === 429) {
      return res.status(503).json({ error: 'Breeth quota exceeded', message: 'Knowledge base temporarily unavailable. Try again later.' });
    }
    return res.status(500).json({ error: 'Internal server error', message: 'Something went wrong. Please try again.' });
  }
});

export default router;
