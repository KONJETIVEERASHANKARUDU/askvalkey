import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';

const router = Router();

const QUESTIONS = [
  {
    id: 'q1',
    question: 'Which data structure does Valkey use for real-time leaderboards?',
    options: ['Hash', 'Sorted Set', 'List', 'Bloom Filter'],
    answer: 1,
    points: 100,
    explanation: 'Sorted Sets (ZADD/ZREVRANGE) provide O(log N) inserts with automatic ranking.',
  },
  {
    id: 'q2',
    question: 'What is the Big-O complexity of SISMEMBER (Set membership check) in Valkey?',
    options: ['O(N)', 'O(N log N)', 'O(1)', 'O(log N)'],
    answer: 2,
    points: 150,
    explanation: 'SISMEMBER runs in O(1) — constant time regardless of set size.',
  },
  {
    id: 'q3',
    question: 'Which Valkey mechanism is used in AskValkey to broadcast events to all clients?',
    options: ['WebSockets', 'Pub/Sub', 'Streams', 'Server-Sent Events'],
    answer: 1,
    points: 100,
    explanation: 'Valkey Pub/Sub (PUBLISH/SUBSCRIBE) broadcasts events; Socket.IO delivers them to browsers.',
  },
  {
    id: 'q4',
    question: 'What does semantic caching eliminate in an AI application?',
    options: ['Database queries', 'Duplicate AI API calls', 'CSS re-renders', 'TLS handshakes'],
    answer: 1,
    points: 100,
    explanation:
      'Semantic caching detects similar questions and returns cached answers, saving AI API calls and latency.',
  },
  {
    id: 'q5',
    question: 'Which Valkey command atomically increments a counter and returns the new value?',
    options: ['ADD', 'INCR', 'PLUS', 'INCREMENT'],
    answer: 1,
    points: 150,
    explanation: 'INCR is atomic — no race conditions even under heavy concurrent load.',
  },
  {
    id: 'q6',
    question: 'What license is Valkey released under?',
    options: ['MIT', 'Apache 2.0', 'BSD 3-Clause', 'GPL v3'],
    answer: 2,
    points: 200,
    explanation: 'Valkey uses the BSD 3-Clause license, maintained by the Linux Foundation.',
  },
  {
    id: 'q7',
    question: 'Which Valkey command sets a key with an expiry time in seconds?',
    options: ['SET key val EXPIRE 60', 'SETEX key 60 val', 'SET key val EX 60', 'Both B and C'],
    answer: 3,
    points: 200,
    explanation: 'Both SETEX and SET...EX work. The modern form is SET key val EX seconds.',
  },
  {
    id: 'q8',
    question: 'AskValkey uses cosine similarity to match questions. What does a score of 1.0 mean?',
    options: ['No match', 'Partial match', 'Perfect match', 'Inverse match'],
    answer: 2,
    points: 100,
    explanation: 'Cosine similarity of 1.0 = identical direction vectors = semantically identical questions.',
  },
  {
    id: 'q9',
    question: 'What is Breeth AI used for in AskValkey?',
    options: ['Text generation (LLM)', 'Intent-aware knowledge graph search', 'Image recognition', 'SQL translation'],
    answer: 1,
    points: 150,
    explanation:
      'Breeth is NOT an LLM. It is an intent-aware memory graph database that stores and retrieves structured facts.',
  },
  {
    id: 'q10',
    question: 'Which Valkey data structure stores conversation history in AskValkey?',
    options: ['Sorted Set', 'String', 'Hash', 'List'],
    answer: 2,
    points: 100,
    explanation: 'Conversation history is stored in a Hash (HSET) keyed by sessionId.',
  },
];

// POST /api/quiz/start — create a new quiz session
router.post('/start', async (req, res) => {
  const { sessionId, playerName } = req.body;
  if (!sessionId || !playerName) return res.status(400).json({ error: 'sessionId and playerName required' });

  const v = getValkeyClient();
  const quizKey = `quiz:session:${sessionId}`;
  await v.hset(quizKey, {
    playerName,
    score: 0,
    current: 0,
    startedAt: Date.now(),
    status: 'active',
  });
  await v.expire(quizKey, 3600);

  // Add to live leaderboard
  await v.zadd('quiz:leaderboard', 0, `${playerName}:${sessionId}`);

  res.json({ ok: true, totalQuestions: QUESTIONS.length });
});

// GET /api/quiz/question/:index — get question (without answer)
router.get('/question/:index', (req, res) => {
  const idx = parseInt(req.params.index);
  if (isNaN(idx) || idx < 0 || idx >= QUESTIONS.length) {
    return res.json({ done: true, totalQuestions: QUESTIONS.length });
  }
  const { answer, ...safe } = QUESTIONS[idx];
  res.json({ ...safe, index: idx, totalQuestions: QUESTIONS.length });
});

// POST /api/quiz/answer — submit an answer
router.post('/answer', async (req, res) => {
  const { sessionId, questionIndex, selectedOption, timeMs } = req.body;
  if (sessionId === undefined || questionIndex === undefined || selectedOption === undefined) {
    return res.status(400).json({ error: 'sessionId, questionIndex, selectedOption required' });
  }

  const v = getValkeyClient();
  const quizKey = `quiz:session:${sessionId}`;
  const session = await v.hgetall(quizKey);
  if (!session || session.status !== 'active') {
    return res.status(400).json({ error: 'No active quiz session' });
  }

  const q = QUESTIONS[questionIndex];
  if (!q) return res.status(400).json({ error: 'Invalid question index' });

  const correct = selectedOption === q.answer;
  // Time bonus: up to 50% extra for answering in < 5s
  const timeBonus = correct ? Math.round(q.points * 0.5 * Math.max(0, 1 - (timeMs || 10000) / 10000)) : 0;
  const earned = correct ? q.points + timeBonus : 0;

  const newScore = parseInt(session.score || 0) + earned;
  const newCurrent = questionIndex + 1;

  await v.hset(quizKey, {
    score: newScore,
    current: newCurrent,
    status: newCurrent >= QUESTIONS.length ? 'done' : 'active',
  });

  // Update quiz leaderboard
  await v.zincrby('quiz:leaderboard', earned, `${session.playerName}:${sessionId}`);

  // Pub/sub broadcast
  const pub = getPubClient();
  await pub.publish(
    'askvalkey:events',
    JSON.stringify({
      type: 'quiz_answer',
      playerName: session.playerName,
      correct,
      earned,
      score: newScore,
      question: q.question,
      timestamp: Date.now(),
    })
  );

  res.json({
    correct,
    correctAnswer: q.answer,
    explanation: q.explanation,
    earned,
    totalScore: newScore,
    done: newCurrent >= QUESTIONS.length,
  });
});

// GET /api/quiz/leaderboard — top 10 quiz scores
router.get('/leaderboard', async (req, res) => {
  const v = getValkeyClient();
  const raw = await v.zrevrange('quiz:leaderboard', 0, 9, 'WITHSCORES');
  const entries = [];
  for (let i = 0; i < raw.length; i += 2) {
    const [name] = raw[i].split(':');
    entries.push({ name, score: parseInt(raw[i + 1]) });
  }
  res.json(entries);
});

export default router;
