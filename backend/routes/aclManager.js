import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

router.get('/whoami', async (req, res) => {
  const client = getValkeyClient();
  try {
    const user = await client.acl('WHOAMI');
    res.json({ command: 'ACL WHOAMI', user });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/list', async (req, res) => {
  const client = getValkeyClient();
  try {
    const list = await client.acl('LIST');
    res.json({ command: 'ACL LIST', users: list });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/cat', async (req, res) => {
  const client = getValkeyClient();
  try {
    const categories = await client.acl('CAT');
    res.json({ command: 'ACL CAT', categories });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/cat/:category', async (req, res) => {
  const client = getValkeyClient();
  try {
    const commands = await client.acl('CAT', req.params.category);
    res.json({ command: `ACL CAT ${req.params.category}`, commands });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/log', async (req, res) => {
  const client = getValkeyClient();
  try {
    const log = await client.acl('LOG');
    res.json({ command: 'ACL LOG', entries: log });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

router.get('/getuser/:username', async (req, res) => {
  const client = getValkeyClient();
  try {
    const info = await client.acl('GETUSER', req.params.username);
    res.json({ command: `ACL GETUSER ${req.params.username}`, info });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
