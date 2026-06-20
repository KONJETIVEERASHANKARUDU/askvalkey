import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';

const router = Router();

// Keep recent messages per channel in a List (capped at 20)
const MSG_CAP = 20;

// GET /channels  — PUBSUB CHANNELS
router.get('/channels', async (req, res) => {
  const v = getValkeyClient();
  const channels = await v.pubsub('channels', 'askvalkey:pubsub:*');
  // Also return our known demo channels even if no subscribers
  const demo = ['askvalkey:pubsub:general', 'askvalkey:pubsub:alerts', 'askvalkey:pubsub:updates', 'askvalkey:pubsub:debug'];
  const all = [...new Set([...demo, ...channels])];
  // Subscriber counts
  const counts = channels.length
    ? await v.pubsub('numsub', ...channels)
    : [];
  const subMap = {};
  for (let i = 0; i < counts.length; i += 2) subMap[counts[i]] = counts[i + 1];
  res.json({ channels: all.map(c => ({ channel: c, subscribers: subMap[c] || 0 })) });
});

// POST /publish  { channel, message }  — PUBLISH
router.post('/publish', async (req, res) => {
  const { channel, message } = req.body;
  if (!channel || !message) return res.status(400).json({ error: 'channel and message required' });
  const fullChannel = channel.startsWith('askvalkey:') ? channel : `askvalkey:pubsub:${channel}`;
  const pub = getPubClient();

  // Persist to list for history
  const v = getValkeyClient();
  const entry = JSON.stringify({ message, ts: Date.now(), channel: fullChannel });
  await v.lpush(`pubsub:history:${fullChannel}`, entry);
  await v.ltrim(`pubsub:history:${fullChannel}`, 0, MSG_CAP - 1);

  const receivers = await pub.publish(fullChannel, message);

  // Also emit via socket.io for browser display
  const io = req.app.get('io');
  if (io) io.emit('pubsub_message', { channel: fullChannel, message, ts: Date.now() });

  res.json({ ok: true, channel: fullChannel, receivers });
});

// GET /history/:channel  — recent messages
router.get('/history/:channel', async (req, res) => {
  const fullChannel = req.params.channel.startsWith('askvalkey:')
    ? req.params.channel
    : `askvalkey:pubsub:${req.params.channel}`;
  const raw = await getValkeyClient().lrange(`pubsub:history:${fullChannel}`, 0, MSG_CAP - 1);
  const messages = raw.map(r => JSON.parse(r));
  res.json({ channel: fullChannel, messages });
});

export default router;
