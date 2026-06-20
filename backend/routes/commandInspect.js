import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// COMMAND COUNT
router.get('/count', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const count = await valkey.command('COUNT');
    res.json({ ok: true, commandCount: Number(count) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// COMMAND DOCS — documentation for specific commands
router.post('/docs', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { commands = ['GET', 'SET', 'HSET', 'ZADD', 'XADD'] } = req.body;
    const result = await valkey.call('COMMAND', 'DOCS', ...commands);
    // Result: [cmdname, {summary, since, group, ...}, ...]
    const docs = {};
    for (let i = 0; i < result.length; i += 2) {
      const name = result[i];
      const fields = result[i + 1];
      const obj = {};
      if (Array.isArray(fields)) {
        for (let j = 0; j < fields.length; j += 2) obj[fields[j]] = fields[j + 1];
      }
      docs[name] = obj;
    }
    res.json({ ok: true, docs });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// COMMAND INFO — arity, flags, first/last key
router.post('/info', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { commands = ['GET', 'SET', 'HSET'] } = req.body;
    const result = await valkey.command('INFO', ...commands);
    const info = result.map(cmd => ({
      name: cmd[0],
      arity: cmd[1],
      flags: cmd[2],
      firstKey: cmd[3],
      lastKey: cmd[4],
      step: cmd[5],
    }));
    res.json({ ok: true, info });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// COMMAND GETKEYS — extract keys a command would touch
router.post('/getkeys', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { cmd = ['MSET', 'key1', 'val1', 'key2', 'val2'] } = req.body;
    const keys = await valkey.call('COMMAND', 'GETKEYS', ...cmd);
    res.json({ ok: true, command: cmd, keys });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// COMMAND LIST — all command names
router.get('/list', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    let list = [];
    try {
      list = await valkey.call('COMMAND', 'LIST');
    } catch {
      // Fallback for older versions
      const cmds = await valkey.command();
      list = cmds.map(c => c[0]).filter(Boolean);
    }
    list = list.filter(Boolean).sort();
    res.json({ ok: true, total: list.length, commands: list });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// LATENCY HISTORY + RESET
router.get('/latency', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const latest = await valkey.latency('LATEST');
    const events = latest.map(([event, ts, latency]) => ({ event, ts, latency }));
    res.json({ ok: true, events });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DEBUG SLEEP — simulate latency spike  
router.post('/debug-sleep', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { seconds = 0.1 } = req.body;
    await valkey.debug('SLEEP', String(seconds));
    res.json({ ok: true, slept: seconds });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DEBUG JMAP — memory usage info (safe command)
router.get('/debug-jmap', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    try {
      const result = await valkey.debug('JMAP');
      res.json({ ok: true, result: String(result) });
    } catch (e) {
      res.json({ ok: false, error: e.message, note: 'DEBUG JMAP may not be available' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
