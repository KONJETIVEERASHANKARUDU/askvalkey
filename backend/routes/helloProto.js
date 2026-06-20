import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// HELLO — negotiate protocol, get server info
router.post('/hello', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { version = 2 } = req.body; // 2 or 3
    // ioredis uses call() for HELLO since it's not natively wrapped
    const result = await valkey.call('HELLO', String(version));
    // Result is array: [key, val, key, val, ...]
    const info = {};
    if (Array.isArray(result)) {
      for (let i = 0; i < result.length; i += 2) {
        info[result[i]] = result[i + 1];
      }
    }
    res.json({ ok: true, proto: version, info });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// HELLO without args — return current negotiated protocol
router.get('/current', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const result = await valkey.call('HELLO');
    const info = {};
    if (Array.isArray(result)) {
      for (let i = 0; i < result.length; i += 2) {
        info[result[i]] = result[i + 1];
      }
    }
    res.json({ ok: true, info });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT INFO — current client metadata
router.get('/client-info', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const raw = await valkey.client('INFO');
    // Parse key=value pairs
    const info = {};
    String(raw).split(' ').forEach(pair => {
      const [k, v] = pair.split('=');
      if (k) info[k.trim()] = v ? v.trim() : '';
    });
    res.json({ ok: true, raw: String(raw), info });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CLIENT SETNAME / GETNAME
router.post('/setname', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { name = 'askvalkey-conn' } = req.body;
    await valkey.client('SETNAME', name);
    const got = await valkey.client('GETNAME');
    res.json({ ok: true, set: name, got });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// RESET — soft reset the connection (RESP2, clears watch/multi etc)
router.post('/reset', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const result = await valkey.call('RESET');
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// SERVER version info from HELLO
router.get('/server-caps', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const result = await valkey.call('HELLO');
    const info = {};
    if (Array.isArray(result)) {
      for (let i = 0; i < result.length; i += 2) {
        info[result[i]] = result[i + 1];
      }
    }
    res.json({
      ok: true,
      server: info.server,
      version: info.version,
      proto: info.proto,
      mode: info.mode,
      role: info.role,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
