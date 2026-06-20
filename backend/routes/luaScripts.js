import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const SCRIPTS = {
  ratelimit: {
    name: 'Rate Limiter',
    description: 'Atomic increment + expire. Prevents race condition in rate limiting.',
    code: `local current = redis.call('INCR', KEYS[1])
if current == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return current`,
    keys: ['lua:rl:user:demo'],
    args: ['60'],
  },
  leaderboard: {
    name: 'Atomic Leaderboard Update',
    description: 'ZINCRBY + ZRANK in one atomic round-trip.',
    code: `redis.call('ZINCRBY', KEYS[1], ARGV[2], ARGV[1])
local rank = redis.call('ZREVRANK', KEYS[1], ARGV[1])
return rank`,
    keys: ['lua:leaderboard'],
    args: ['player1', '10'],
  },
  cas: {
    name: 'Compare-And-Swap (CAS)',
    description: 'Atomic compare-and-set without WATCH/MULTI.',
    code: `local current = redis.call('GET', KEYS[1])
if current == ARGV[1] then
  redis.call('SET', KEYS[1], ARGV[2])
  return 1
end
return 0`,
    keys: ['lua:cas:flag'],
    args: ['old_value', 'new_value'],
  },
  counter: {
    name: 'Capped Counter',
    description: 'Increment only if below cap — prevents overshoot.',
    code: `local val = tonumber(redis.call('GET', KEYS[1]) or 0)
local cap = tonumber(ARGV[1])
if val < cap then
  return redis.call('INCR', KEYS[1])
end
return val`,
    keys: ['lua:capped'],
    args: ['10'],
  },
};

router.get('/scripts', (req, res) => {
  res.json({ scripts: Object.entries(SCRIPTS).map(([id, s]) => ({ id, ...s })) });
});

router.post('/eval/:id', async (req, res) => {
  const { id } = req.params;
  const { args } = req.body;
  const script = SCRIPTS[id];
  if (!script) return res.status(404).json({ error: 'unknown script' });
  const client = getValkeyClient();
  try {
    const evalArgs = args || script.args;
    const result = await client.eval(script.code, script.keys.length, ...script.keys, ...evalArgs);
    res.json({
      script: script.name,
      command: `EVAL "${script.code.slice(0, 40)}..." ${script.keys.length} ${script.keys.join(' ')} ${evalArgs.join(' ')}`,
      result,
      keys: script.keys,
      args: evalArgs,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/load/:id', async (req, res) => {
  const { id } = req.params;
  const script = SCRIPTS[id];
  if (!script) return res.status(404).json({ error: 'unknown script' });
  const client = getValkeyClient();
  try {
    const sha = await client.script('LOAD', script.code);
    res.json({
      command: `SCRIPT LOAD "${script.code.slice(0, 40)}..."`,
      sha,
      note: 'Use EVALSHA with this SHA to avoid re-sending script on every call',
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/evalsha', async (req, res) => {
  const { sha, keys = [], args = [] } = req.body;
  const client = getValkeyClient();
  try {
    const result = await client.evalsha(sha, keys.length, ...keys, ...args);
    res.json({ command: `EVALSHA ${sha} ${keys.length} ${keys.join(' ')} ${args.join(' ')}`, result });
  } catch (e) {
    res.status(500).json({ error: e.message, tip: 'Load the script first with /load/:id' });
  }
});

export default router;
