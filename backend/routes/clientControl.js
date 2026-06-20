import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// CLIENT LIST — list all connected clients
router.get('/list', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const raw = await valkey.client('LIST');
    const clients = String(raw).trim().split('\n').map(line => {
      const obj = {};
      line.trim().split(' ').forEach(pair => {
        const [k, v] = pair.split('=');
        if (k) obj[k] = v || '';
      });
      return obj;
    }).filter(c => Object.keys(c).length > 0);
    res.json({ ok: true, count: clients.length, clients });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT INFO — current connection info
router.get('/info', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const raw = await valkey.client('INFO');
    const info = {};
    String(raw).trim().split(' ').forEach(pair => {
      const [k, v] = pair.split('=');
      if (k) info[k.trim()] = v ? v.trim() : '';
    });
    res.json({ ok: true, raw: String(raw).trim(), info });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT PAUSE — pause accepting commands for ms
router.post('/pause', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { timeout = 500, mode = 'WRITE' } = req.body; // WRITE or ALL
    const result = await valkey.client('PAUSE', String(timeout), mode);
    res.json({ ok: true, timeout, mode, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT UNPAUSE — resume
router.post('/unpause', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const result = await valkey.client('UNPAUSE');
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT NO-EVICT — protect connection from eviction
router.post('/no-evict', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { on = true } = req.body;
    const result = await valkey.client('NO-EVICT', on ? 'ON' : 'OFF');
    res.json({ ok: true, noEvict: on, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT NO-TOUCH — prevent updating LRU/LFU for this client
router.post('/no-touch', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { on = true } = req.body;
    const result = await valkey.client('NO-TOUCH', on ? 'ON' : 'OFF');
    res.json({ ok: true, noTouch: on, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT SETNAME / GETNAME
router.post('/setname', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { name = 'askvalkey' } = req.body;
    await valkey.client('SETNAME', name);
    const got = await valkey.client('GETNAME');
    res.json({ ok: true, set: name, got });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT ID — unique ID of this connection
router.get('/id', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const id = await valkey.client('ID');
    res.json({ ok: true, clientId: Number(id) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
