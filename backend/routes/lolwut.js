import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/lolwut', async (req, res) => {
  const { version } = req.query;
  const client = getValkeyClient();
  try {
    const args = version ? ['VERSION', parseInt(version)] : [];
    const art = await client.lolwut(...args);
    res.json({ command: `LOLWUT${version ? ` VERSION ${version}` : ''}`, art });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/debug-object/:key', async (req, res) => {
  const client = getValkeyClient();
  try {
    const info = await client.debug('OBJECT', req.params.key);
    res.json({ command: `DEBUG OBJECT ${req.params.key}`, info });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/debug-jmap', async (req, res) => {
  // Safe no-op alternative
  const client = getValkeyClient();
  try {
    const info = await client.info('server');
    const lines = info.split('\r\n').filter(l => l && !l.startsWith('#'));
    const parsed = Object.fromEntries(lines.map(l => l.split(':').map(s => s.trim())));
    res.json({
      command: 'INFO server',
      note: 'DEBUG JMAP omitted for safety — here is server info instead',
      server: {
        version: parsed['redis_version'],
        mode: parsed['redis_mode'],
        os: parsed['os'],
        arch: parsed['arch_bits'],
        uptime_days: parsed['uptime_in_days'],
        hz: parsed['hz'],
        aof_enabled: parsed['aof_enabled'],
      },
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/ping-latency', async (req, res) => {
  const client = getValkeyClient();
  const times = [];
  for (let i = 0; i < 10; i++) {
    const t0 = process.hrtime.bigint();
    await client.ping();
    const t1 = process.hrtime.bigint();
    times.push(Number(t1 - t0) / 1e3); // microseconds
  }
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const min = Math.min(...times);
  const max = Math.max(...times);
  res.json({
    command: 'PING × 10',
    latencyUs: { avg: avg.toFixed(1), min: min.toFixed(1), max: max.toFixed(1) },
    samples: times.map(t => +t.toFixed(1)),
  });
});

router.get('/object-help', async (req, res) => {
  const client = getValkeyClient();
  try {
    const help = await client.object('HELP');
    res.json({ command: 'OBJECT HELP', help });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
