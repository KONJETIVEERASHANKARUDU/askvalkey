import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';
import { createHash } from 'crypto';

const router = Router();

// POST /api/poll/create
router.post('/create', async (req, res) => {
  const { question, options } = req.body;
  if (!question || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'question and at least 2 options required' });
  }

  const v = getValkeyClient();
  const pollId = createHash('sha256').update(question + Date.now()).digest('hex').slice(0, 8);
  const key = `poll:${pollId}`;

  await v.hset(key, {
    question,
    options: JSON.stringify(options),
    createdAt: Date.now(),
    totalVotes: 0,
  });
  // Init vote counters
  for (let i = 0; i < options.length; i++) {
    await v.hset(key, `vote_${i}`, 0);
  }
  await v.expire(key, 24 * 3600);
  await v.lpush('poll:list', pollId);
  await v.ltrim('poll:list', 0, 19);

  res.json({ pollId, question, options });
});

// POST /api/poll/vote
router.post('/vote', async (req, res) => {
  const { pollId, optionIndex, voterKey } = req.body;
  if (pollId === undefined || optionIndex === undefined) {
    return res.status(400).json({ error: 'pollId and optionIndex required' });
  }

  const v = getValkeyClient();
  const key = `poll:${pollId}`;
  const poll = await v.hgetall(key);
  if (!poll) return res.status(404).json({ error: 'Poll not found' });

  // Optional dedup per voter
  if (voterKey) {
    const dedupeKey = `poll:voted:${pollId}:${voterKey}`;
    const alreadyVoted = await v.get(dedupeKey);
    if (alreadyVoted) return res.status(409).json({ error: 'Already voted' });
    await v.set(dedupeKey, '1', 'EX', 24 * 3600);
  }

  await v.hincrby(key, `vote_${optionIndex}`, 1);
  await v.hincrby(key, 'totalVotes', 1);

  // Get fresh results
  const updated = await v.hgetall(key);
  const options = JSON.parse(updated.options);
  const votes = options.map((_, i) => parseInt(updated[`vote_${i}`] || 0));
  const total = parseInt(updated.totalVotes);

  // Broadcast
  const pub = getPubClient();
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'poll_vote',
    pollId,
    question: updated.question,
    votes,
    total,
    timestamp: Date.now(),
  }));

  res.json({ pollId, question: updated.question, options, votes, total });
});

// GET /api/poll/:pollId
router.get('/:pollId', async (req, res) => {
  const v = getValkeyClient();
  const key = `poll:${req.params.pollId}`;
  const poll = await v.hgetall(key);
  if (!poll || !poll.question) return res.status(404).json({ error: 'Poll not found' });

  const options = JSON.parse(poll.options);
  const votes = options.map((_, i) => parseInt(poll[`vote_${i}`] || 0));
  const ttl = await v.ttl(key);
  res.json({
    pollId: req.params.pollId,
    question: poll.question,
    options,
    votes,
    total: parseInt(poll.totalVotes || 0),
    ttl,
  });
});

// GET /api/poll/list/all
router.get('/list/all', async (req, res) => {
  const v = getValkeyClient();
  const ids = await v.lrange('poll:list', 0, 9);
  if (!ids.length) return res.json([]);

  const polls = await Promise.all(
    ids.map(async (pollId) => {
      const poll = await v.hgetall(`poll:${pollId}`);
      if (!poll || !poll.question) return null;
      const options = JSON.parse(poll.options);
      const votes = options.map((_, i) => parseInt(poll[`vote_${i}`] || 0));
      return { pollId, question: poll.question, options, votes, total: parseInt(poll.totalVotes || 0) };
    })
  );
  res.json(polls.filter(Boolean));
});

export default router;
