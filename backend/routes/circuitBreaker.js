import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

// Circuit breaker states: CLOSED (normal), OPEN (failing), HALF-OPEN (testing)
const THRESHOLD = 5;      // failures before OPEN
const TIMEOUT = 30;       // seconds to stay OPEN before HALF-OPEN
const HALF_OPEN_LIMIT = 2; // successes to CLOSE again

function getKeys(service) {
  return {
    failures: `cb:${service}:failures`,
    state: `cb:${service}:state`,
    successes: `cb:${service}:successes`,
    lastFailure: `cb:${service}:lastfail`,
  };
}

const SERVICES = ['payment-api', 'email-service', 'auth-service', 'inventory-api'];

// GET /services  — list all circuit breakers
router.get('/services', async (req, res) => {
  const v = getValkeyClient();
  const states = await Promise.all(SERVICES.map(async svc => {
    const k = getKeys(svc);
    const [state, failures, successes, ttl] = await Promise.all([
      v.get(k.state), v.get(k.failures), v.get(k.successes), v.ttl(k.failures),
    ]);
    return {
      service: svc,
      state: state || 'CLOSED',
      failures: parseInt(failures || 0),
      successes: parseInt(successes || 0),
      ttl: ttl > 0 ? ttl : null,
      threshold: THRESHOLD,
    };
  }));
  res.json({ services: states });
});

// POST /call  { service, success }  — simulate a call result
router.post('/call', async (req, res) => {
  const { service, success } = req.body;
  if (!SERVICES.includes(service)) return res.status(400).json({ error: 'unknown service' });
  const v = getValkeyClient();
  const k = getKeys(service);

  const currentState = await v.get(k.state) || 'CLOSED';

  if (currentState === 'OPEN') {
    const ttl = await v.ttl(k.failures);
    if (ttl > 0) {
      return res.json({ allowed: false, state: 'OPEN', message: `Circuit OPEN — retry in ${ttl}s`, ttl });
    }
    // Timeout expired → HALF-OPEN
    await v.set(k.state, 'HALF-OPEN');
    await v.del(k.successes);
  }

  if (success) {
    if (currentState === 'HALF-OPEN' || (await v.get(k.state)) === 'HALF-OPEN') {
      const sc = await v.incr(k.successes);
      if (sc >= HALF_OPEN_LIMIT) {
        await v.del(k.failures, k.state, k.successes);
        return res.json({ allowed: true, state: 'CLOSED', message: 'Circuit CLOSED — service recovered', stateChange: true });
      }
      return res.json({ allowed: true, state: 'HALF-OPEN', successes: sc, needed: HALF_OPEN_LIMIT });
    }
    // Normal success — reset failures
    await v.del(k.failures);
    return res.json({ allowed: true, state: 'CLOSED' });
  } else {
    // Failure
    const count = await v.incr(k.failures);
    if (count === 1) await v.expire(k.failures, TIMEOUT * 4); // failures window
    if (count >= THRESHOLD) {
      await v.set(k.state, 'OPEN', 'EX', TIMEOUT);
      await v.set(k.lastFailure, Date.now());
      return res.json({ allowed: false, state: 'OPEN', failures: count, message: `Circuit OPEN after ${count} failures`, stateChange: true });
    }
    return res.json({ allowed: true, state: 'CLOSED', failures: count, remaining: THRESHOLD - count });
  }
});

// POST /reset/:service  — manually reset
router.post('/reset/:service', async (req, res) => {
  const k = getKeys(req.params.service);
  await getValkeyClient().del(k.failures, k.state, k.successes, k.lastFailure);
  res.json({ ok: true, service: req.params.service, state: 'CLOSED' });
});

export default router;
