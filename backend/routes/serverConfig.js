import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// GET /info — full server info parsed into sections
router.get('/info', async (req, res) => {
  const raw = await getValkeyClient().info();
  const sections = {};
  let current = 'general';
  for (const line of raw.split('\r\n')) {
    if (line.startsWith('# ')) { current = line.slice(2).toLowerCase(); sections[current] = {}; }
    else if (line.includes(':')) {
      const [k, v] = line.split(':');
      if (!sections[current]) sections[current] = {};
      sections[current][k.trim()] = v.trim();
    }
  }
  res.json({ sections });
});

// GET /config?pattern=*  — CONFIG GET
router.get('/config', async (req, res) => {
  const { pattern = 'maxmemory*' } = req.query;
  const v = getValkeyClient();
  const raw = await v.config('GET', pattern);
  const config = {};
  for (let i = 0; i < raw.length; i += 2) config[raw[i]] = raw[i + 1];
  res.json({ pattern, config });
});

// POST /config  { key, value }  — CONFIG SET (safe params only)
const SAFE_CONFIGS = ['hz', 'loglevel', 'slowlog-log-slower-than', 'latency-monitor-threshold'];
router.post('/config', async (req, res) => {
  const { key, value } = req.body;
  if (!SAFE_CONFIGS.includes(key)) return res.status(400).json({ error: `Only safe params allowed: ${SAFE_CONFIGS.join(', ')}` });
  await getValkeyClient().config('SET', key, value);
  res.json({ ok: true, key, value });
});

// GET /dbsize
router.get('/dbsize', async (req, res) => {
  const [size, memory] = await Promise.all([
    getValkeyClient().dbsize(),
    getValkeyClient().info('memory'),
  ]);
  const usedMatch = memory.match(/used_memory_human:(\S+)/);
  const peakMatch = memory.match(/used_memory_peak_human:(\S+)/);
  res.json({ keys: size, usedMemory: usedMatch?.[1], peakMemory: peakMatch?.[1] });
});

// GET /slowlog  — last 10 slow queries
router.get('/slowlog', async (req, res) => {
  const raw = await getValkeyClient().slowlog('GET', 10);
  const entries = (raw || []).map(e => ({
    id: e[0], timestamp: e[1], duration_us: e[2],
    command: Array.isArray(e[3]) ? e[3].join(' ') : String(e[3]),
  }));
  res.json({ entries });
});

export default router;
