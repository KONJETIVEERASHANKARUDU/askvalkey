import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/list', async (req, res) => {
  const client = getValkeyClient();
  try {
    const raw = await client.client('LIST');
    // Parse the CLIENT LIST output into structured objects
    const clients = raw.split('\n').filter(Boolean).map(line => {
      const fields = {};
      line.split(' ').forEach(part => {
        const [k, v] = part.split('=');
        if (k && v !== undefined) fields[k] = v;
      });
      return fields;
    });
    res.json({ command: 'CLIENT LIST', clients, count: clients.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/info', async (req, res) => {
  const client = getValkeyClient();
  try {
    const info = await client.client('INFO');
    res.json({ command: 'CLIENT INFO', info });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/setname', async (req, res) => {
  const { name = 'askvalkey-demo' } = req.body;
  const client = getValkeyClient();
  try {
    await client.client('SETNAME', name);
    const got = await client.client('GETNAME');
    res.json({ command: `CLIENT SETNAME ${name}`, name: got });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/getname', async (req, res) => {
  const client = getValkeyClient();
  try {
    const name = await client.client('GETNAME');
    res.json({ command: 'CLIENT GETNAME', name: name || '(not set)' });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/id', async (req, res) => {
  const client = getValkeyClient();
  try {
    const id = await client.client('ID');
    res.json({ command: 'CLIENT ID', id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/no-evict', async (req, res) => {
  const { on = true } = req.body;
  const client = getValkeyClient();
  try {
    await client.client('NO-EVICT', on ? 'ON' : 'OFF');
    res.json({ command: `CLIENT NO-EVICT ${on ? 'ON' : 'OFF'}`, ok: true, note: 'Prevents this connection from being evicted under memory pressure' });
  } catch (e) {
    res.json({ error: e.message, note: 'Not all Valkey versions support NO-EVICT' });
  }
});

export default router;
