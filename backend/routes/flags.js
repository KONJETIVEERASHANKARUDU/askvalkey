import { Router } from 'express';
import { getValkeyClient, getPubClient } from '../services/valkeyClient.js';

const router = Router();

// GET /api/flags/all
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const keys = await v.keys('flag:*');
  if (keys.length === 0) {
    // Seed default flags
    await seedDefaults(v);
    return res.json(await getAllFlags(v));
  }
  res.json(await getAllFlags(v));
});

async function getAllFlags(v) {
  const keys = await v.keys('flag:*');
  return Promise.all(
    keys.map(async (k) => {
      const data = await v.hgetall(k);
      return {
        name: k.replace('flag:', ''),
        enabled: data?.enabled === 'true',
        description: data?.description || '',
        updatedAt: parseInt(data?.updatedAt || 0),
        rollout: parseInt(data?.rollout || 100),
      };
    })
  );
}

async function seedDefaults(v) {
  const defaults = [
    { name: 'dark_mode', enabled: true, description: 'Enable dark mode UI', rollout: 100 },
    { name: 'ai_suggestions', enabled: true, description: 'Show AI-powered suggestions', rollout: 100 },
    { name: 'beta_quiz', enabled: false, description: 'New quiz format (beta)', rollout: 20 },
    { name: 'streaming_responses', enabled: false, description: 'Stream AI responses word-by-word', rollout: 0 },
    { name: 'geo_features', enabled: true, description: 'Enable geolocation features', rollout: 100 },
    { name: 'advanced_analytics', enabled: false, description: 'Detailed analytics dashboard', rollout: 50 },
  ];
  for (const f of defaults) {
    await v.hset(`flag:${f.name}`, { enabled: f.enabled, description: f.description, rollout: f.rollout, updatedAt: Date.now() });
  }
}

// PUT /api/flags/:name
router.put('/:name', async (req, res) => {
  const { enabled, description, rollout } = req.body;
  const { name } = req.params;
  const safeKey = `flag:${name.replace(/[^a-z0-9_]/gi, '_').slice(0, 60)}`;

  const v = getValkeyClient();
  const pub = getPubClient();

  const updates = { updatedAt: Date.now() };
  if (typeof enabled === 'boolean') updates.enabled = enabled;
  if (description !== undefined) updates.description = description.slice(0, 200);
  if (rollout !== undefined) updates.rollout = Math.min(100, Math.max(0, parseInt(rollout) || 0));

  await v.hset(safeKey, updates);

  // Publish invalidation event so all connected clients pick up the change
  await pub.publish('askvalkey:events', JSON.stringify({
    type: 'flag_changed',
    flag: name,
    enabled: updates.enabled,
    ts: Date.now(),
  }));

  res.json({ ok: true, name, ...updates });
});

// DELETE /api/flags/:name
router.delete('/:name', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`flag:${req.params.name}`);
  res.json({ ok: true });
});

// POST /api/flags/check  — check if flag is on for a specific user (rollout %)
router.post('/check', async (req, res) => {
  const { flag, userId } = req.body;
  if (!flag || !userId) return res.status(400).json({ error: 'flag and userId required' });

  const v = getValkeyClient();
  const data = await v.hgetall(`flag:${flag}`);
  if (!data) return res.json({ flag, userId, enabled: false, reason: 'Flag not found' });

  if (data.enabled !== 'true') return res.json({ flag, userId, enabled: false, reason: 'Flag disabled' });

  // Simple rollout: hash userId to 0-99, enable if < rollout%
  const hash = userId.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
  const bucket = hash % 100;
  const inRollout = bucket < parseInt(data.rollout || 100);

  res.json({ flag, userId, enabled: inRollout, rollout: parseInt(data.rollout), bucket, reason: inRollout ? 'In rollout' : 'Outside rollout %' });
});

export default router;
