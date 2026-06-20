import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';

const router = Router();

// Collect real-time Valkey metrics into time-series buckets
async function collectMetrics() {
  const v = getValkeyClient();
  const ts = Math.floor(Date.now() / 1000);
  const info = await v.info();

  const parse = (key) => {
    const m = info.match(new RegExp(`${key}:(\\S+)`));
    return m ? parseFloat(m[1]) : 0;
  };

  const metrics = {
    used_memory: parse('used_memory'),
    connected_clients: parse('connected_clients'),
    total_commands: parse('total_commands_processed'),
    keyspace_hits: parse('keyspace_hits'),
    keyspace_misses: parse('keyspace_misses'),
    ops_per_sec: parse('instantaneous_ops_per_sec'),
  };

  // Store each metric as a time-series sorted set: score=ts, value=JSON
  for (const [key, val] of Object.entries(metrics)) {
    await v.zadd(`metrics:ts:${key}`, ts, JSON.stringify({ ts, val }));
    // Keep only last 60 data points
    await v.zremrangebyrank(`metrics:ts:${key}`, 0, -61);
  }

  return { ts, ...metrics };
}

// GET /api/metrics/current  — live snapshot
router.get('/current', async (req, res) => {
  const data = await collectMetrics();
  res.json(data);
});

// GET /api/metrics/series/:metric  — last N points
router.get('/series/:metric', async (req, res) => {
  const { metric } = req.params;
  const VALID = ['used_memory', 'connected_clients', 'total_commands', 'keyspace_hits', 'keyspace_misses', 'ops_per_sec'];
  if (!VALID.includes(metric)) return res.status(400).json({ error: 'invalid metric' });

  const v = getValkeyClient();
  const raw = await v.zrange(`metrics:ts:${metric}`, 0, -1);
  res.json(raw.map((r) => JSON.parse(r)));
});

// GET /api/metrics/all-series  — all metrics, last 30 pts each
router.get('/all-series', async (req, res) => {
  await collectMetrics(); // fresh point
  const v = getValkeyClient();
  const METRICS = ['used_memory', 'connected_clients', 'ops_per_sec', 'keyspace_hits', 'keyspace_misses'];
  const result = {};
  await Promise.all(
    METRICS.map(async (m) => {
      const raw = await v.zrange(`metrics:ts:${m}`, -30, -1);
      result[m] = raw.map((r) => JSON.parse(r));
    })
  );

  // Thresholds for alerting
  const latest = result.used_memory?.slice(-1)[0]?.val || 0;
  const alerts = [];
  if (latest > 50 * 1024 * 1024) alerts.push({ level: 'warn', msg: 'Memory > 50MB' });
  const misses = result.keyspace_misses?.slice(-1)[0]?.val || 0;
  const hits = result.keyspace_hits?.slice(-1)[0]?.val || 0;
  const hitRate = hits + misses > 0 ? hits / (hits + misses) : 1;
  if (hitRate < 0.5) alerts.push({ level: 'warn', msg: `Cache hit rate low: ${(hitRate * 100).toFixed(1)}%` });

  res.json({ series: result, alerts });
});

export default router;
