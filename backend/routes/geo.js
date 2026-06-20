import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Seed some locations
const LOCATIONS = [
  { name: 'Amazon HYD13', lat: 17.4399, lon: 78.3489, type: 'office' },
  { name: 'Hitech City', lat: 17.4435, lon: 78.3772, type: 'hub' },
  { name: 'Gachibowli', lat: 17.4401, lon: 78.3489, type: 'hub' },
  { name: 'Banjara Hills', lat: 17.4156, lon: 78.4472, type: 'delivery' },
  { name: 'Jubilee Hills', lat: 17.4310, lon: 78.4074, type: 'delivery' },
  { name: 'Madhapur', lat: 17.4483, lon: 78.3915, type: 'hub' },
  { name: 'Kondapur', lat: 17.4600, lon: 78.3590, type: 'delivery' },
  { name: 'Secunderabad', lat: 17.4399, lon: 78.4983, type: 'office' },
  { name: 'LB Nagar', lat: 17.3500, lon: 78.5520, type: 'delivery' },
  { name: 'Kukatpally', lat: 17.4849, lon: 78.3996, type: 'delivery' },
];

// POST /api/geo/seed
router.post('/seed', async (req, res) => {
  const v = getValkeyClient();
  const args = LOCATIONS.flatMap((l) => [l.lon, l.lat, l.name]);
  await v.geoadd('geo:locations', ...args);
  // Store metadata in hash
  for (const l of LOCATIONS) {
    await v.hset(`geo:meta:${l.name}`, { type: l.type, lat: l.lat, lon: l.lon });
  }
  res.json({ ok: true, seeded: LOCATIONS.length });
});

// GET /api/geo/nearby?lat=&lon=&radius=&unit=km
router.get('/nearby', async (req, res) => {
  const { lat, lon, radius = 5, unit = 'km' } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: 'lat and lon required' });
  const safeRadius = Math.min(parseFloat(radius) || 5, 100);

  const v = getValkeyClient();
  // Ensure data exists
  const count = await v.zcard('geo:locations');
  if (count === 0) {
    const args = LOCATIONS.flatMap((l) => [l.lon, l.lat, l.name]);
    await v.geoadd('geo:locations', ...args);
  }

  const results = await v.georadius(
    'geo:locations', parseFloat(lon), parseFloat(lat),
    safeRadius, unit, 'WITHCOORD', 'WITHDIST', 'COUNT', 20, 'ASC'
  );

  const places = results.map(([name, dist, [rlon, rlat]]) => ({
    name,
    distance: parseFloat(dist).toFixed(2),
    unit,
    lat: parseFloat(rlat).toFixed(6),
    lon: parseFloat(rlon).toFixed(6),
  }));

  res.json({ center: { lat: parseFloat(lat), lon: parseFloat(lon) }, radius: safeRadius, unit, results: places });
});

// GET /api/geo/distance?from=&to=&unit=km
router.get('/distance', async (req, res) => {
  const { from, to, unit = 'km' } = req.query;
  if (!from || !to) return res.status(400).json({ error: 'from and to required' });

  const v = getValkeyClient();
  const dist = await v.geodist('geo:locations', from, to, unit);
  if (dist === null) return res.status(404).json({ error: 'One or both locations not found' });
  res.json({ from, to, distance: parseFloat(dist).toFixed(3), unit });
});

// GET /api/geo/all
router.get('/all', async (req, res) => {
  const v = getValkeyClient();
  const count = await v.zcard('geo:locations');
  if (count === 0) {
    const args = LOCATIONS.flatMap((l) => [l.lon, l.lat, l.name]);
    await v.geoadd('geo:locations', ...args);
  }
  const members = await v.zrange('geo:locations', 0, -1);
  const places = await Promise.all(
    members.map(async (name) => {
      const pos = await v.geopos('geo:locations', name);
      const meta = await v.hgetall(`geo:meta:${name}`);
      return {
        name,
        lat: pos[0] ? parseFloat(pos[0][1]).toFixed(6) : null,
        lon: pos[0] ? parseFloat(pos[0][0]).toFixed(6) : null,
        type: meta?.type || 'unknown',
      };
    })
  );
  res.json(places);
});

export default router;
