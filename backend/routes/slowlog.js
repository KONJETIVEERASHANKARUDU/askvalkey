import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/get', async (req, res) => {
  const client = getValkeyClient();
  const { count = 10 } = req.query;
  try {
    const raw = await client.slowlog('GET', Number(count));
    const entries = raw.map(e => ({
      id: e[0],
      timestamp: e[1],
      duration: e[2],
      command: Array.isArray(e[3]) ? e[3].join(' ') : String(e[3]),
      clientAddr: e[4] || '',
      clientName: e[5] || '',
    }));
    res.json({ command: `SLOWLOG GET ${count}`, entries });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/len', async (req, res) => {
  const client = getValkeyClient();
  try {
    const len = await client.slowlog('LEN');
    res.json({ command: 'SLOWLOG LEN', len });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/reset', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.slowlog('RESET');
    res.json({ command: 'SLOWLOG RESET', ok: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/configure', async (req, res) => {
  const client = getValkeyClient();
  const { threshold = 10000 } = req.body; // microseconds
  try {
    await client.config('SET', 'slowlog-log-slower-than', Number(threshold));
    const cfg = await client.config('GET', 'slowlog-log-slower-than');
    res.json({ command: `CONFIG SET slowlog-log-slower-than ${threshold}`, config: cfg });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/generate', async (req, res) => {
  const client = getValkeyClient();
  try {
    // Temporarily set very low threshold to capture these commands
    await client.config('SET', 'slowlog-log-slower-than', 0);
    const pipe = client.pipeline();
    for (let i = 0; i < 50; i++) pipe.set(`slw:gen:${i}`, `val${i}`);
    for (let i = 0; i < 50; i++) pipe.get(`slw:gen:${i}`);
    await pipe.exec();
    // Reset threshold to 10ms
    await client.config('SET', 'slowlog-log-slower-than', 10000);
    res.json({ ok: true, message: 'Generated 100 commands with threshold=0, reset to 10ms' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
