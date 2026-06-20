import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// BITFIELD as packed struct — store game player stats
// Offsets: bits 0-7=level(u8), bits 8-15=health(u8), bits 16-31=score(u16), bits 32-47=gold(u16)

// Field layout: level=u8@#0, health=u8@#1, score=u16@#2, gold=u16@#3
const BF_FIELDS = {
  level:  { type: 'u8',  offset: '#0' },
  health: { type: 'u8',  offset: '#1' },
  score:  { type: 'u16', offset: '#2' },
  gold:   { type: 'u16', offset: '#3' },
};

// POST /set  { player, field, value }  — BITFIELD SET
router.post('/set', async (req, res) => {
  const { player = 'player1', field, value } = req.body;
  const f = BF_FIELDS[field];
  if (!f) return res.status(400).json({ error: 'field must be level|health|score|gold' });
  const v = getValkeyClient();
  const [old] = await v.bitfield(`bf:player:${player}`, 'SET', f.type, f.offset, value);
  res.json({ ok: true, player, field, value, old });
});

// POST /incrby  { player, field, by }  — BITFIELD INCRBY with OVERFLOW WRAP
router.post('/incrby', async (req, res) => {
  const { player = 'player1', field, by = 1 } = req.body;
  const f = BF_FIELDS[field];
  if (!f) return res.status(400).json({ error: 'field must be level|health|score|gold' });
  const v = getValkeyClient();
  const [newVal] = await v.bitfield(`bf:player:${player}`, 'OVERFLOW', 'WRAP', 'INCRBY', f.type, f.offset, by);
  res.json({ ok: true, player, field, increment: by, newValue: newVal });
});

// GET /player/:name  — BITFIELD GET all fields
router.get('/player/:name', async (req, res) => {
  const v = getValkeyClient();
  const key = `bf:player:${req.params.name}`;
  const [level, health, score, gold] = await v.bitfield(
    key,
    'GET', 'u8', '#0',
    'GET', 'u8', '#1',
    'GET', 'u16', '#2',
    'GET', 'u16', '#3'
  );
  res.json({ player: req.params.name, level: level||0, health: health||0, score: score||0, gold: gold||0 });
});

// POST /init  — initialize demo players
router.post('/init', async (req, res) => {
  const v = getValkeyClient();
  const players = [
    { name: 'player1', level: 5, health: 100, score: 1500, gold: 250 },
    { name: 'player2', level: 12, health: 75, score: 4800, gold: 1200 },
    { name: 'player3', level: 3, health: 50, score: 300, gold: 50 },
  ];
  for (const p of players) {
    const key = `bf:player:${p.name}`;
    await v.bitfield(
      key,
      'SET', 'u8', '#0', p.level,
      'SET', 'u8', '#1', p.health,
      'SET', 'u16', '#2', p.score,
      'SET', 'u16', '#3', p.gold
    );
  }
  res.json({ ok: true, initialized: players.length });
});

// GET /all  — list all bf:player:* keys
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const [, keys] = await v.scan(0, 'MATCH', 'bf:player:*', 'COUNT', 50);
  const players = await Promise.all(keys.map(async k => {
    const name = k.replace('bf:player:', '');
    const [level, health, score, gold] = await v.bitfield(
      k,
      'GET', 'u8', '#0',
      'GET', 'u8', '#1',
      'GET', 'u16', '#2',
      'GET', 'u16', '#3'
    );
    return { name, level: level||0, health: health||0, score: score||0, gold: gold||0 };
  }));
  res.json({ players });
});

export default router;
