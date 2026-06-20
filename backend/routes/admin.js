import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// GET /api/admin/info — Valkey server info summary
router.get('/info', async (req, res) => {
  try {
    const v = getValkeyClient();
    const raw = await v.info();
    const lines = raw.split('\r\n');
    const parse = (key) => {
      const line = lines.find((l) => l.startsWith(key + ':'));
      return line ? line.split(':')[1] : 'N/A';
    };
    res.json({
      version: parse('redis_version'),
      uptime_seconds: parse('uptime_in_seconds'),
      connected_clients: parse('connected_clients'),
      used_memory_human: parse('used_memory_human'),
      total_commands_processed: parse('total_commands_processed'),
      keyspace_hits: parse('keyspace_hits'),
      keyspace_misses: parse('keyspace_misses'),
      role: parse('role'),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/admin/keys — all keys with type + TTL
router.get('/keys', async (req, res) => {
  try {
    const v = getValkeyClient();
    const keys = await v.keys('*');
    if (keys.length === 0) return res.json([]);

    const results = await Promise.all(
      keys.map(async (key) => {
        const [type, ttl] = await Promise.all([v.type(key), v.ttl(key)]);
        let preview = null;
        try {
          if (type === 'string') {
            const raw = await v.get(key);
            // If it looks like a JSON embedding array, truncate
            if (raw && raw.startsWith('[')) {
              preview = '[Float32 embedding vector…]';
            } else if (raw && raw.startsWith('{')) {
              const parsed = JSON.parse(raw);
              preview = JSON.stringify(parsed).slice(0, 120);
            } else {
              preview = raw ? raw.slice(0, 120) : null;
            }
          } else if (type === 'hash') {
            const data = await v.hgetall(key);
            preview = JSON.stringify(data).slice(0, 120);
          } else if (type === 'zset') {
            const members = await v.zrevrange(key, 0, 4, 'WITHSCORES');
            preview = members.join(', ').slice(0, 120);
          } else if (type === 'list') {
            const items = await v.lrange(key, 0, 4);
            preview = items.join(', ').slice(0, 120);
          } else if (type === 'set') {
            const members = await v.smembers(key);
            preview = members.join(', ').slice(0, 120);
          }
        } catch {}
        return { key, type, ttl, preview };
      })
    );

    // Sort: app keys first, then embeddings
    results.sort((a, b) => {
      const score = (k) => {
        if (k.key.startsWith('cache:qa:')) return 0;
        if (k.key.startsWith('stats:')) return 1;
        if (k.key.startsWith('leaderboard:')) return 2;
        if (k.key.startsWith('agent:')) return 3;
        if (k.key.startsWith('history:')) return 4;
        if (k.key.startsWith('ratelimit:')) return 5;
        if (k.key.startsWith('quiz:')) return 6;
        if (k.key.startsWith('embedding:')) return 9;
        return 7;
      };
      return score(a) - score(b);
    });

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/admin/key — delete a specific key
router.delete('/key', async (req, res) => {
  const { key } = req.body;
  if (!key) return res.status(400).json({ error: 'key required' });
  try {
    const v = getValkeyClient();
    await v.del(key);
    res.json({ deleted: key });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
