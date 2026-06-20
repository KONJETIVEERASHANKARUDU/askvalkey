import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';
import ioredis from 'ioredis';

const router = Router();
const EVENT_BUFFER_KEY = 'ksevt:buffer';
const MAX_EVENTS = 40;

// Dedicated subscriber for keyspace events
let ksSub = null;
const eventBuffer = [];

function initKsSub() {
  if (ksSub) return;
  ksSub = new ioredis({ host: '127.0.0.1', port: 6379, lazyConnect: false });
  ksSub.psubscribe('__keyevent@0__:*', '__keyspace@0__:*').catch(() => {});
  ksSub.on('pmessage', (pattern, channel, message) => {
    // skip our own buffer key to avoid recursion
    if (channel.includes(EVENT_BUFFER_KEY)) return;
    eventBuffer.unshift({ pattern, channel, message, ts: Date.now() });
    if (eventBuffer.length > MAX_EVENTS) eventBuffer.length = MAX_EVENTS;
  });
}

router.post('/configure', async (req, res) => {
  const client = getValkeyClient();
  const { flags = 'KEA' } = req.body;
  try {
    await client.config('SET', 'notify-keyspace-events', flags);
    initKsSub();
    const cfg = await client.config('GET', 'notify-keyspace-events');
    res.json({ command: `CONFIG SET notify-keyspace-events ${flags}`, config: cfg[1] || cfg });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/config', async (req, res) => {
  const client = getValkeyClient();
  try {
    const cfg = await client.config('GET', 'notify-keyspace-events');
    const val = Array.isArray(cfg) ? cfg[1] : cfg;
    res.json({ command: 'CONFIG GET notify-keyspace-events', value: val || '(empty)' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/trigger', async (req, res) => {
  const client = getValkeyClient();
  try {
    await client.set('ksevt:demo:string', 'hello', 'EX', 10);
    await client.incr('ksevt:demo:counter');
    await client.lpush('ksevt:demo:list', 'item1', 'item2');
    await client.hset('ksevt:demo:hash', 'f1', 'v1');
    await client.expire('ksevt:demo:string', 5);
    await client.del('ksevt:demo:list');
    res.json({ ok: true, message: 'Triggered: SET, INCR, LPUSH, HSET, EXPIRE, DEL', ops: 6 });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/events', async (req, res) => {
  res.json({ events: eventBuffer.slice(0, 30), total: eventBuffer.length });
});

router.post('/clear', async (req, res) => {
  eventBuffer.length = 0;
  res.json({ ok: true });
});

export default router;
