import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// PUBSUB CHANNELS — list active pub/sub channels matching pattern
router.get('/channels', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { pattern = '*' } = req.query;
    const channels = await valkey.pubsub('CHANNELS', pattern);
    res.json({ ok: true, pattern, channels, count: channels.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBSUB NUMSUB — subscriber count per channel
router.post('/numsub', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { channels = ['askvalkey:events', 'askvalkey:chat', 'askvalkey:notifications'] } = req.body;
    const result = await valkey.pubsub('NUMSUB', ...channels);
    // Result: [chan, count, chan, count, ...]
    const counts = {};
    for (let i = 0; i < result.length; i += 2) {
      counts[result[i]] = Number(result[i + 1]);
    }
    res.json({ ok: true, counts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBSUB NUMPAT — number of active pattern subscriptions
router.get('/numpat', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const count = await valkey.pubsub('NUMPAT');
    res.json({ ok: true, patternSubscriptions: Number(count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBSUB SHARDCHANNELS — list active sharded pub/sub channels (Valkey 7+)
router.get('/shardchannels', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { pattern = '*' } = req.query;
    let channels = [];
    try {
      channels = await valkey.pubsub('SHARDCHANNELS', pattern);
    } catch {
      channels = []; // Not supported on older versions
    }
    res.json({ ok: true, pattern, channels, count: channels.length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUBSUB SHARDNUMSUB — subscriber count for sharded channels
router.post('/shardnumsub', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { channels = [] } = req.body;
    let counts = {};
    try {
      if (channels.length > 0) {
        const result = await valkey.pubsub('SHARDNUMSUB', ...channels);
        for (let i = 0; i < result.length; i += 2) {
          counts[result[i]] = Number(result[i + 1]);
        }
      }
    } catch {
      counts = {};
    }
    res.json({ ok: true, counts });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Publish a test message to trigger subscriber counts
router.post('/publish-test', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { channel = 'askvalkey:events', message = 'pubsub-stats-test' } = req.body;
    const receivers = await valkey.publish(channel, message);
    res.json({ ok: true, channel, message, receivers });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
