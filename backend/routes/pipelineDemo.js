import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const KEYS = Array.from({ length: 50 }, (_, i) => `pipeline:bench:key${i}`);
const VALUE = 'benchmark-value-'.repeat(4);

// Seed benchmark keys
router.post('/seed', async (req, res) => {
  const client = getValkeyClient();
  const pipeline = client.pipeline();
  KEYS.forEach(k => pipeline.set(k, VALUE));
  await pipeline.exec();
  res.json({ ok: true, keysSeeded: KEYS.length });
});

// Pipeline: all 50 GETs in one round-trip
router.get('/pipeline', async (req, res) => {
  const client = getValkeyClient();
  const start = Date.now();
  const pipeline = client.pipeline();
  KEYS.forEach(k => pipeline.get(k));
  const results = await pipeline.exec();
  const ms = Date.now() - start;
  res.json({
    mode: 'PIPELINE',
    command: `pipeline.get(key0) ... pipeline.get(key49)\npipeline.exec() → single round-trip`,
    keysRead: KEYS.length,
    durationMs: ms,
    roundTrips: 1,
    sample: results?.slice(0, 3).map(r => r?.[1]?.slice(0, 20)) || [],
  });
});

// Single: 50 sequential GETs (N round-trips)
router.get('/sequential', async (req, res) => {
  const client = getValkeyClient();
  const start = Date.now();
  const results = [];
  for (const k of KEYS) {
    results.push(await client.get(k));
  }
  const ms = Date.now() - start;
  res.json({
    mode: 'SEQUENTIAL',
    command: `GET key0\nGET key1\n...\nGET key49  (50 separate round-trips)`,
    keysRead: KEYS.length,
    durationMs: ms,
    roundTrips: KEYS.length,
    sample: results.slice(0, 3).map(v => v?.slice(0, 20)) || [],
  });
});

// Multi-exec pipeline
router.get('/multi', async (req, res) => {
  const client = getValkeyClient();
  const start = Date.now();
  const multi = client.multi();
  KEYS.slice(0, 20).forEach(k => multi.get(k));
  const results = await multi.exec();
  const ms = Date.now() - start;
  res.json({
    mode: 'MULTI/EXEC',
    command: `MULTI\nGET key0 ... GET key19\nEXEC`,
    keysRead: 20,
    durationMs: ms,
    roundTrips: 1,
    atomic: true,
    sample: results?.slice(0, 3).map(r => r?.slice(0, 20)) || [],
  });
});

export default router;
