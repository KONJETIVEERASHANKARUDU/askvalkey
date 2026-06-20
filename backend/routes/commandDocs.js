import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/count', async (req, res) => {
  const client = getValkeyClient();
  const count = await client.command('COUNT');
  res.json({ command: 'COMMAND COUNT', count });
});

router.get('/list', async (req, res) => {
  const client = getValkeyClient();
  try {
    const list = await client.command('LIST');
    res.json({ command: 'COMMAND LIST', commands: list, total: list.length });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/info/:cmd', async (req, res) => {
  const client = getValkeyClient();
  try {
    const info = await client.command('INFO', req.params.cmd);
    res.json({ command: `COMMAND INFO ${req.params.cmd}`, info });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/docs/:cmd', async (req, res) => {
  const client = getValkeyClient();
  try {
    const docs = await client.command('DOCS', req.params.cmd);
    res.json({ command: `COMMAND DOCS ${req.params.cmd}`, docs });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.post('/getkeys', async (req, res) => {
  const { cmdline = ['SET', 'mykey', 'value'] } = req.body;
  const client = getValkeyClient();
  try {
    const keys = await client.command('GETKEYS', ...cmdline);
    res.json({ command: `COMMAND GETKEYS ${cmdline.join(' ')}`, keys });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
