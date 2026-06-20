import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/latest', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.latency('LATEST');
    res.json({ command: 'LATENCY LATEST', events: raw });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/history/:event', async (req, res) => {
  const client = getValkeyClient();
  try {
    const history = await client.latency('HISTORY', req.params.event);
    res.json({ command: `LATENCY HISTORY ${req.params.event}`, history });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/reset', async (req, res) => {
  const client = getValkeyClient();
  try {
    const cleared = await client.latency('RESET');
    res.json({ command: 'LATENCY RESET', cleared, ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Also expose DEBUG SLEEP to trigger a latency event (short, safe)
router.post('/trigger', async (req, res) => {
  const client = getValkeyClient();
  try {
    // Generate some latency by running many commands fast
    const pipeline = client.pipeline();
    for (let i = 0; i < 1000; i++) pipeline.set(`lat:tmp:${i}`, 'x');
    await pipeline.exec();
    // Delete them
    const pipeline2 = client.pipeline();
    for (let i = 0; i < 1000; i++) pipeline2.del(`lat:tmp:${i}`);
    await pipeline2.exec();
    res.json({ ok: true, note: 'Ran 2000 commands to potentially trigger latency events' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/ping-histogram', async (req, res) => {
  const client = getValkeyClient();
  const buckets = { '<100us': 0, '100-500us': 0, '500us-1ms': 0, '1-5ms': 0, '>5ms': 0 };
  const samples = 20;
  for (let i = 0; i < samples; i++) {
    const t0 = process.hrtime.bigint();
    await client.ping();
    const us = Number(process.hrtime.bigint() - t0) / 1000;
    if (us < 100) buckets['<100us']++;
    else if (us < 500) buckets['100-500us']++;
    else if (us < 1000) buckets['500us-1ms']++;
    else if (us < 5000) buckets['1-5ms']++;
    else buckets['>5ms']++;
  }
  res.json({ command: `PING × ${samples}`, buckets, samples });
});

export default router;
