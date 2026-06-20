import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Valkey Functions (7.0+) — FUNCTION LOAD / FCALL / FUNCTION LIST
// Uses #!lua shebang syntax

const MYLIB_CODE = `#!lua name=mylib

redis.register_function('myfunc_hello', function(keys, args)
  return 'Hello from Valkey Functions, ' .. (args[1] or 'world') .. '!'
end)

redis.register_function('myfunc_counter', function(keys, args)
  local val = redis.call('INCR', keys[1])
  return val
end)

redis.register_function('myfunc_setnx_ttl', function(keys, args)
  local set = redis.call('SET', keys[1], args[1], 'NX', 'EX', args[2])
  return set
end)
`;

router.post('/load', async (req, res) => {
  const client = getValkeyClient();
  try {
    // Try to delete existing lib first
    try { await client.function('DELETE', 'mylib'); } catch {}
    const result = await client.function('LOAD', MYLIB_CODE);
    res.json({
      command: `FUNCTION LOAD "#!lua name=mylib\\n..."`,
      result,
      registered: ['myfunc_hello', 'myfunc_counter', 'myfunc_setnx_ttl'],
    });
  } catch (e) {
    res.status(500).json({ error: e.message, tip: 'Requires Valkey 7.0+' });
  }
});

router.get('/list', async (req, res) => {
  const client = getValkeyClient();
  try {
    const libs = await client.function('LIST', 'WITHCODE');
    res.json({ command: 'FUNCTION LIST WITHCODE', libs });
  } catch (e) {
    res.status(500).json({ error: e.message, tip: 'Requires Valkey 7.0+' });
  }
});

router.post('/fcall/:func', async (req, res) => {
  const { func } = req.params;
  const { keys = [], args = ['world'] } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.fcall(func, keys.length, ...keys, ...args);
    res.json({
      command: `FCALL ${func} ${keys.length} ${[...keys, ...args].join(' ')}`,
      result,
    });
  } catch (e) {
    res.status(500).json({ error: e.message, tip: 'Load the library first with POST /load' });
  }
});

router.delete('/delete', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.function('DELETE', 'mylib');
    res.json({ command: 'FUNCTION DELETE mylib', ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/stats', async (req, res) => {
  const client = getValkeyClient();
  try {
    const stats = await client.function('STATS');
    res.json({ command: 'FUNCTION STATS', stats });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
