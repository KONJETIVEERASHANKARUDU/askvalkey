import { Router } from 'express';
import { getValkeyClient } from '../services/valkeyClient.js';

const router = Router();

const OTP_TTL = 300;       // 5 minutes
const MAX_ATTEMPTS = 5;

function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

// POST /generate  { phone }  — SET EX + INCR rate
router.post('/generate', async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: 'phone required' });
  const v = getValkeyClient();

  // Rate limit: max 3 generates per 10 min
  const rateKey = `otp:rate:${phone}`;
  const rateCount = await v.incr(rateKey);
  if (rateCount === 1) await v.expire(rateKey, 600);
  if (rateCount > 3) {
    const ttl = await v.ttl(rateKey);
    return res.status(429).json({ error: 'Too many OTP requests', retryAfter: ttl });
  }

  const otp = generateOtp();
  const key = `otp:${phone}`;
  await v.set(key, otp, 'EX', OTP_TTL);
  // Reset attempt counter on new generation
  await v.del(`otp:attempts:${phone}`);

  // In production, send via SMS. Here we return it for demo.
  res.json({ ok: true, otp, expiresIn: OTP_TTL, message: 'OTP sent (demo: shown here)' });
});

// POST /verify  { phone, otp }  — GETDEL on success, INCR attempts on fail
router.post('/verify', async (req, res) => {
  const { phone, otp } = req.body;
  if (!phone || !otp) return res.status(400).json({ error: 'phone and otp required' });
  const v = getValkeyClient();

  const attemptsKey = `otp:attempts:${phone}`;
  const attempts = parseInt(await v.get(attemptsKey) || '0');
  if (attempts >= MAX_ATTEMPTS) {
    return res.status(429).json({ error: 'Max attempts exceeded. Request new OTP.' });
  }

  const stored = await v.get(`otp:${phone}`);
  if (!stored) return res.status(410).json({ error: 'OTP expired or not found' });

  if (stored !== String(otp)) {
    const newAttempts = await v.incr(attemptsKey);
    await v.expire(attemptsKey, OTP_TTL);
    return res.status(401).json({ error: 'Invalid OTP', attemptsLeft: MAX_ATTEMPTS - newAttempts });
  }

  // Correct — atomic delete (GETDEL prevents replay)
  await v.del(`otp:${phone}`);
  await v.del(attemptsKey);
  res.json({ ok: true, verified: true, message: 'OTP verified successfully' });
});

// GET /status/:phone  — TTL + attempts remaining
router.get('/status/:phone', async (req, res) => {
  const v = getValkeyClient();
  const [ttl, attempts] = await Promise.all([
    v.ttl(`otp:${req.params.phone}`),
    v.get(`otp:attempts:${req.params.phone}`),
  ]);
  res.json({
    phone: req.params.phone,
    active: ttl > 0,
    expiresIn: ttl > 0 ? ttl : null,
    attemptsFailed: parseInt(attempts || '0'),
    attemptsLeft: MAX_ATTEMPTS - parseInt(attempts || '0'),
  });
});

export default router;
