import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const ADS = [
  { id: 'ad_valkey', label: 'Valkey — Open Source & Fast', url: 'https://valkey.io' },
  { id: 'ad_breeth', label: 'Breeth — Intent-aware AI Memory', url: 'https://www.thebreeth.com' },
  { id: 'ad_react_hyd', label: 'React Hyderabad Meetup', url: 'https://reacthyderabad.com' },
  { id: 'ad_linux_found', label: 'Linux Foundation Projects', url: 'https://linuxfoundation.org' },
  { id: 'ad_hackathon', label: 'Build Beyond Limits 2.0 Hackathon', url: 'https://github.com/reacthyderabad/build-beyond-limits-2.0' },
];

// Seed ads into Valkey if not already present
async function ensureAds() {
  const v = getValkeyClient();
  for (const ad of ADS) {
    const exists = await v.exists(`ad:${ad.id}:meta`);
    if (!exists) {
      await v.hset(`ad:${ad.id}:meta`, { label: ad.label, url: ad.url, createdAt: Date.now() });
    }
  }
}
ensureAds().catch(() => {});

// POST /api/adclick/click/:adId — record a click with dedup (1 click per IP per hour)
router.post('/click/:adId', async (req, res) => {
  const { adId } = req.params;
  const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || 'unknown';
  const clientId = req.body.clientId || ip;

  const ad = ADS.find((a) => a.id === adId);
  if (!ad) return res.status(404).json({ error: 'Ad not found' });

  const v = getValkeyClient();
  const dedupeKey = `ad:dedup:${adId}:${clientId}`;
  const alreadyClicked = await v.get(dedupeKey);

  if (alreadyClicked) {
    const totalClicks = parseInt(await v.get(`ad:${adId}:clicks`) || '0');
    return res.json({ adId, deduplicated: true, totalClicks, message: 'Click already counted within 1 hour' });
  }

  // Record dedup flag (expires in 1 hour)
  await v.set(dedupeKey, '1', 'EX', 3600);

  // Atomic increment total clicks
  const totalClicks = await v.incr(`ad:${adId}:clicks`);

  // Increment hourly bucket (for time-series chart)
  const hourBucket = Math.floor(Date.now() / 3600000);
  await v.incr(`ad:${adId}:hour:${hourBucket}`);
  await v.expire(`ad:${adId}:hour:${hourBucket}`, 48 * 3600);

  // Update sorted set leaderboard of ads by clicks
  await v.zadd('ad:leaderboard', totalClicks, adId);

  res.json({ adId, deduplicated: false, totalClicks });
});

// GET /api/adclick/stats — all ad stats sorted by clicks
router.get('/stats', async (req, res) => {
  const v = getValkeyClient();
  const ranked = await v.zrevrange('ad:leaderboard', 0, -1, 'WITHSCORES');

  // Build initial map from leaderboard
  const clickMap = {};
  for (let i = 0; i < ranked.length; i += 2) {
    clickMap[ranked[i]] = parseInt(ranked[i + 1]);
  }

  const stats = await Promise.all(
    ADS.map(async (ad) => {
      const totalClicks = clickMap[ad.id] || parseInt(await v.get(`ad:${ad.id}:clicks`) || '0');
      // Get last 6 hours of data
      const now = Math.floor(Date.now() / 3600000);
      const hourly = await Promise.all(
        Array.from({ length: 6 }, (_, i) =>
          v.get(`ad:${ad.id}:hour:${now - (5 - i)}`).then((v) => parseInt(v || '0'))
        )
      );
      return { ...ad, totalClicks, hourly };
    })
  );

  // Sort by total clicks desc
  stats.sort((a, b) => b.totalClicks - a.totalClicks);
  res.json(stats);
});

export default router;
