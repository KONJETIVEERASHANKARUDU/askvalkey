import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Pre-seed some users
const USERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank'];

router.get('/users', (req, res) => res.json({ users: USERS }));

// POST /follow  { from, to }
router.post('/follow', async (req, res) => {
  const { from, to } = req.body;
  if (!from || !to || from === to) return res.status(400).json({ error: 'invalid users' });
  const v = getValkeyClient();
  await Promise.all([
    v.sadd(`social:following:${from}`, to),
    v.sadd(`social:followers:${to}`, from),
  ]);
  res.json({ ok: true });
});

// POST /unfollow  { from, to }
router.post('/unfollow', async (req, res) => {
  const { from, to } = req.body;
  const v = getValkeyClient();
  await Promise.all([
    v.srem(`social:following:${from}`, to),
    v.srem(`social:followers:${to}`, from),
  ]);
  res.json({ ok: true });
});

// GET /following/:user
router.get('/following/:user', async (req, res) => {
  const members = await getValkeyClient().smembers(`social:following:${req.params.user}`);
  res.json({ user: req.params.user, following: members });
});

// GET /followers/:user
router.get('/followers/:user', async (req, res) => {
  const members = await getValkeyClient().smembers(`social:followers:${req.params.user}`);
  res.json({ user: req.params.user, followers: members });
});

// GET /mutual?a=alice&b=bob  — SINTER
router.get('/mutual', async (req, res) => {
  const { a, b } = req.query;
  if (!a || !b) return res.status(400).json({ error: 'need a and b' });
  const v = getValkeyClient();
  const mutual = await v.sinter(`social:following:${a}`, `social:following:${b}`);
  res.json({ a, b, mutual });
});

// GET /suggest?user=alice  — SDIFF: friends-of-friends minus already-following
router.get('/suggest', async (req, res) => {
  const { user } = req.query;
  if (!user) return res.status(400).json({ error: 'need user' });
  const v = getValkeyClient();
  const following = await v.smembers(`social:following:${user}`);
  if (!following.length) return res.json({ user, suggestions: [] });

  // Union of everyone followed by user's friends
  const friendKeys = following.map(f => `social:following:${f}`);
  const friendsOfFriends = await v.sunion(...friendKeys);

  // SDIFF: remove already-following + self
  const exclude = new Set([...following, user]);
  const suggestions = friendsOfFriends.filter(u => !exclude.has(u));
  res.json({ user, suggestions });
});

// GET /union?a=alice&b=bob  — SUNION combined following
router.get('/union', async (req, res) => {
  const { a, b } = req.query;
  if (!a || !b) return res.status(400).json({ error: 'need a and b' });
  const union = await getValkeyClient().sunion(`social:following:${a}`, `social:following:${b}`);
  res.json({ a, b, union });
});

// GET /stats/:user
router.get('/stats/:user', async (req, res) => {
  const v = getValkeyClient();
  const [followingCount, followerCount] = await Promise.all([
    v.scard(`social:following:${req.params.user}`),
    v.scard(`social:followers:${req.params.user}`),
  ]);
  res.json({ user: req.params.user, followingCount, followerCount });
});

export default router;
