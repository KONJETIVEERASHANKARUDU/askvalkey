import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

function parseInfoSection(raw) {
  const obj = {};
  raw.split('\r\n').forEach(line => {
    if (!line || line.startsWith('#')) return;
    const idx = line.indexOf(':');
    if (idx === -1) return;
    obj[line.slice(0, idx)] = line.slice(idx + 1);
  });
  return obj;
}

router.get('/replication', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.info('replication');
    res.json({ command: 'INFO replication', data: parseInfoSection(raw) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/server', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.info('server');
    res.json({ command: 'INFO server', data: parseInfoSection(raw) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/clients', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.info('clients');
    res.json({ command: 'INFO clients', data: parseInfoSection(raw) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/stats', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.info('stats');
    res.json({ command: 'INFO stats', data: parseInfoSection(raw) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/memory', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.info('memory');
    res.json({ command: 'INFO memory', data: parseInfoSection(raw) });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.get('/all', async (req, res) => {
  const client = getValkeyClient();
  try {
    const sections = ['server', 'clients', 'memory', 'stats', 'replication'];
    const results = {};
    for (const s of sections) {
      const raw = await client.info(s);
      results[s] = parseInfoSection(raw);
    }
    res.json({ command: 'INFO [multiple]', sections: results });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

export default router;
