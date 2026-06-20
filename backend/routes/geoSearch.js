import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Seed locations
router.post('/seed', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    await valkey.del('geo:cities');
    await valkey.geoadd('geo:cities',
      78.4867, 17.3850, 'Hyderabad',
      72.8777, 19.0760, 'Mumbai',
      88.3639, 22.5726, 'Kolkata',
      80.2707, 13.0827, 'Chennai',
      77.5946, 12.9716, 'Bangalore',
      77.2090, 28.6139, 'Delhi',
      73.8567, 18.5204, 'Pune',
      72.5714, 23.0225, 'Ahmedabad',
      76.9558, 8.5241,  'Thiruvananthapuram',
      74.8723, 15.3647, 'Dharwad'
    );
    res.json({ ok: true, message: '10 Indian cities seeded into geo:cities' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GEOSEARCH — box or radius around a member or lon/lat
router.post('/search', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const {
      from = 'member', member = 'Hyderabad', lon = 78.4867, lat = 17.385,
      shape = 'circle', radius = 500, width = 800, height = 600,
      unit = 'km', order = 'ASC', count = 10, withcoord = true, withdist = true
    } = req.body;

    const args = ['geo:cities'];
    if (from === 'member') {
      args.push('FROMMEMBER', member);
    } else {
      args.push('FROMLONLAT', String(lon), String(lat));
    }

    if (shape === 'circle') {
      args.push('BYRADIUS', String(radius), unit);
    } else {
      args.push('BYBOX', String(width), String(height), unit);
    }

    args.push(order);
    if (count) args.push('COUNT', String(count));
    if (withdist) args.push('WITHDIST');
    if (withcoord) args.push('WITHCOORD');

    const results = await valkey.call('GEOSEARCH', ...args);
    res.json({ ok: true, results, args: args.join(' ') });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GEOSEARCHSTORE — search and store result in a new key
router.post('/searchstore', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const {
      dest = 'geo:results', member = 'Hyderabad',
      radius = 400, unit = 'km', order = 'ASC', count = 5
    } = req.body;

    await valkey.del(dest);
    const stored = await valkey.call(
      'GEOSEARCHSTORE', dest, 'geo:cities',
      'FROMMEMBER', member, 'BYRADIUS', String(radius), unit,
      order, 'COUNT', String(count)
    );

    // Read the stored zset
    const members = await valkey.zrange(dest, 0, -1, 'WITHSCORES');
    res.json({ ok: true, stored, dest, members });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GEOHASH — get base32 geohash string for members
router.post('/geohash', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { members = ['Hyderabad', 'Mumbai', 'Bangalore'] } = req.body;
    const hashes = await valkey.geohash('geo:cities', ...members);
    const result = members.map((m, i) => ({ member: m, hash: hashes[i] }));
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GEOPOS — coordinates for members
router.post('/geopos', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { members = ['Hyderabad', 'Mumbai', 'Bangalore'] } = req.body;
    const positions = await valkey.geopos('geo:cities', ...members);
    const result = members.map((m, i) => ({
      member: m,
      lon: positions[i] ? parseFloat(positions[i][0]) : null,
      lat: positions[i] ? parseFloat(positions[i][1]) : null,
    }));
    res.json({ ok: true, result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GEODIST — distance between two members
router.get('/dist', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { from = 'Hyderabad', to = 'Bangalore', unit = 'km' } = req.query;
    const dist = await valkey.geodist('geo:cities', from, to, unit);
    res.json({ ok: true, from, to, distance: dist ? parseFloat(dist) : null, unit });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
