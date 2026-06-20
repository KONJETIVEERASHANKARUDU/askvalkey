import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// WAIT — block until replicas acknowledged writes (or timeout)
router.post('/wait', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { numreplicas = 0, timeout = 100 } = req.body;
    // Do a write first so WAIT has something to check
    await valkey.set('wait:probe', Date.now().toString());
    const start = Date.now();
    const acknowledged = await valkey.wait(String(numreplicas), String(timeout));
    const elapsed = Date.now() - start;
    res.json({
      ok: true,
      numreplicas: Number(numreplicas),
      timeout: Number(timeout),
      acknowledged: Number(acknowledged),
      elapsed,
      note: `${acknowledged} replica(s) acknowledged within ${timeout}ms`,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// INFO replication — replicas and lag
router.get('/replication', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const raw = await valkey.info('replication');
    const section = {};
    raw.split('\r\n').forEach(line => {
      if (line && !line.startsWith('#')) {
        const [k, v] = line.split(':');
        if (k) section[k.trim()] = v ? v.trim() : '';
      }
    });
    res.json({ ok: true, replication: section });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// OBJECT ENCODING / IDLETIME as write lag indicators
router.get('/probe', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const key = 'wait:probe';
    const val = await valkey.get(key);
    const encoding = await valkey.object('ENCODING', key).catch(() => 'unknown');
    const idletime = await valkey.object('IDLETIME', key).catch(() => null);
    res.json({ ok: true, key, val, encoding, idletime: Number(idletime) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Simulate write burst then WAIT
router.post('/burst', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { count = 10, numreplicas = 0, timeout = 200 } = req.body;
    const pipeline = valkey.pipeline();
    for (let i = 0; i < count; i++) {
      pipeline.set(`wait:burst:${i}`, `val${i}`);
    }
    await pipeline.exec();
    const start = Date.now();
    const acks = await valkey.wait(String(numreplicas), String(timeout));
    const elapsed = Date.now() - start;
    res.json({ ok: true, writes: count, acknowledged: Number(acks), elapsed, numreplicas });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
