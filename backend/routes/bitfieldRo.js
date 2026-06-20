import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Seed a bitfield key
router.post('/seed', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    await valkey.del('bf:demo', 'bfro:demo');
    // Store: age=25 (u8@0), score=1000 (u16@8), level=5 (u4@24)
    await valkey.bitfield('bf:demo',
      'SET', 'u8', '#0', '25',
      'SET', 'u16', '#1', '1000',
      'SET', 'u4', '24', '5'
    );
    // Copy same data to read-only key
    await valkey.copy('bf:demo', 'bfro:demo');
    res.json({ ok: true, message: 'bf:demo seeded with u8=25, u16=1000, u4=5' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// BITFIELD — full read/write with GET/SET/INCRBY/OVERFLOW
router.post('/bitfield', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key = 'bf:demo', ops = [] } = req.body;
    // ops: [{cmd:'GET'|'SET'|'INCRBY', type:'u8', offset:'#0', value:0}]
    if (ops.length === 0) {
      // Default: read all three fields
      const results = await valkey.bitfield(key,
        'GET', 'u8', '#0',
        'GET', 'u16', '#1',
        'GET', 'u4', '24'
      );
      return res.json({ ok: true, key, fields: [
        { name: 'age', type: 'u8', offset: '#0', value: results[0] },
        { name: 'score', type: 'u16', offset: '#1', value: results[1] },
        { name: 'level', type: 'u4', offset: '24', value: results[2] },
      ]});
    }
    const args = [];
    ops.forEach(o => {
      args.push(o.cmd, o.type, o.offset);
      if (o.cmd !== 'GET') args.push(String(o.value));
    });
    const results = await valkey.bitfield(key, ...args);
    res.json({ ok: true, key, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// BITFIELD_RO — read-only, only GET operations allowed
router.post('/bitfield-ro', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { key = 'bf:demo' } = req.body;
    // BITFIELD_RO only supports GET
    const results = await valkey.call('BITFIELD_RO', key,
      'GET', 'u8', '#0',
      'GET', 'u16', '#1',
      'GET', 'u4', '24'
    );
    res.json({ ok: true, key, readOnly: true, fields: [
      { name: 'age', type: 'u8', offset: '#0', value: results[0] },
      { name: 'score', type: 'u16', offset: '#1', value: results[1] },
      { name: 'level', type: 'u4', offset: '24', value: results[2] },
    ]});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// BITFIELD with OVERFLOW wrap/sat/fail
router.post('/overflow', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const { overflow = 'WRAP', type = 'u8', offset = '#0', incr = 250 } = req.body;
    await valkey.del('bf:overflow');
    await valkey.bitfield('bf:overflow', 'SET', 'u8', '#0', '10');
    const result = await valkey.bitfield('bf:overflow',
      'OVERFLOW', overflow,
      'INCRBY', type, offset, String(incr)
    );
    const current = await valkey.bitfield('bf:overflow', 'GET', 'u8', '#0');
    res.json({ ok: true, overflow, incr, result, current: current[0] });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Compare BITFIELD vs BITFIELD_RO
router.get('/compare', async (req, res) => {
  try {
    const valkey = getValkeyClient();
    const bfResult = await valkey.bitfield('bf:demo', 'GET', 'u8', '#0', 'GET', 'u16', '#1');
    const bfroResult = await valkey.call('BITFIELD_RO', 'bf:demo', 'GET', 'u8', '#0', 'GET', 'u16', '#1');
    res.json({
      ok: true,
      bitfield: { age: bfResult[0], score: bfResult[1], writable: true },
      bitfield_ro: { age: bfroResult[0], score: bfroResult[1], writable: false },
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
