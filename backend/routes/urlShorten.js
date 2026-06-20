import { Router } from 'express';
import { createHash } from 'crypto';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

function makeCode(url) {
  return createHash('sha256').update(url + Date.now()).digest('hex').slice(0, 7);
}

function isValidUrl(u) {
  try { new URL(u); return true; } catch { return false; }
}

// POST /api/urlshorten/create
router.post('/create', async (req, res) => {
  const { url, ttlHours = 24, alias } = req.body;
  if (!url || !isValidUrl(url)) return res.status(400).json({ error: 'Valid URL required' });

  const v = getValkeyClient();
  const code = alias?.slice(0, 12).replace(/[^a-zA-Z0-9_-]/g, '') || makeCode(url);
  const key = `url:${code}`;

  const exists = await v.get(key);
  if (exists && !alias) {
    // return existing
    const data = JSON.parse(exists);
    return res.json({ code, shortUrl: `http://localhost:3001/r/${code}`, ...data });
  }

  const data = { url, createdAt: Date.now(), clicks: 0, ttlHours };
  await v.set(key, JSON.stringify(data), 'EX', Math.floor(ttlHours * 3600));
  await v.zadd('url:index', Date.now(), code);
  await v.expire('url:index', 7 * 24 * 3600);

  res.json({ code, shortUrl: `http://localhost:3001/r/${code}`, ...data });
});

// GET /r/:code — redirect
router.get('/resolve/:code', async (req, res) => {
  const v = getValkeyClient();
  const key = `url:${req.params.code}`;
  const raw = await v.get(key);
  if (!raw) return res.status(404).json({ error: 'Short URL not found or expired' });

  const data = JSON.parse(raw);
  data.clicks += 1;
  const ttl = await v.ttl(key);
  await v.set(key, JSON.stringify(data), 'EX', ttl > 0 ? ttl : 86400);
  res.json({ url: data.url, clicks: data.clicks });
});

// GET /api/urlshorten/list
router.get('/list', async (req, res) => {
  const v = getValkeyClient();
  const codes = await v.zrevrange('url:index', 0, 19);
  if (!codes.length) return res.json([]);

  const entries = await Promise.all(
    codes.map(async (code) => {
      const raw = await v.get(`url:${code}`);
      if (!raw) return null;
      const data = JSON.parse(raw);
      const ttl = await v.ttl(`url:${code}`);
      return { code, shortUrl: `http://localhost:3001/r/${code}`, ...data, ttl };
    })
  );
  res.json(entries.filter(Boolean));
});

// DELETE /api/urlshorten/:code
router.delete('/:code', async (req, res) => {
  const v = getValkeyClient();
  await v.del(`url:${req.params.code}`);
  await v.zrem('url:index', req.params.code);
  res.json({ deleted: req.params.code });
});

export default router;
