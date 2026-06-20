import { useState } from 'react';

const DEMO_PHONES = ['+91-9876543210', '+91-8765432109', '+91-7654321098'];

export default function OtpVerifier() {
  const [phone, setPhone] = useState(DEMO_PHONES[0]);
  const [otpInput, setOtpInput] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState(null);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);
  const [loading, setLoading] = useState('');

  const addLog = (cmd, result) => setLog(l => [{ cmd, result, ts: Date.now() }, ...l.slice(0, 9)]);

  async function generate() {
    setLoading('generate');
    setResult(null);
    const res = await fetch('/api/otp/generate', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone }),
    }).then(r => r.json());
    setLoading('');
    if (res.error) { setResult({ error: res.error }); return; }
    setGeneratedOtp(res.otp);
    setOtpInput(res.otp); // auto-fill for demo
    addLog(`SET otp:${phone} ${res.otp} EX ${res.expiresIn}`, `OK | expires in ${res.expiresIn}s`);
    loadStatus();
  }

  async function verify() {
    if (!otpInput) return;
    setLoading('verify');
    const res = await fetch('/api/otp/verify', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, otp: otpInput }),
    }).then(r => r.json());
    setLoading('');
    setResult(res);
    if (res.verified) {
      addLog(`GETDEL otp:${phone}`, `Verified ✓ — key deleted (no replay possible)`);
      setGeneratedOtp(null);
    } else {
      addLog(`INCR otp:attempts:${phone}`, res.error);
    }
    loadStatus();
  }

  async function loadStatus() {
    const res = await fetch(`/api/otp/status/${encodeURIComponent(phone)}`).then(r => r.json());
    setStatus(res);
  }

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔐 OTP / 2FA</h2>
        <p className="text-slate-400 text-xs">SET EX · GETDEL · INCR · TTL — Short-lived secret storage</p>
      </div>

      {/* Phone */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Phone Number</div>
        <div className="flex gap-2 flex-wrap mb-2">
          {DEMO_PHONES.map(p => (
            <button key={p} onClick={() => { setPhone(p); setGeneratedOtp(null); setResult(null); setStatus(null); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${phone === p ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {p}
            </button>
          ))}
        </div>
        <button onClick={generate} disabled={loading === 'generate'}
          className="w-full bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium text-sm transition-colors">
          {loading === 'generate' ? 'Generating…' : '📤 Generate OTP'}
        </button>
      </div>

      {/* OTP box */}
      {generatedOtp && (
        <div className="bg-emerald-900/30 border border-emerald-700/50 rounded-xl p-4 text-center">
          <div className="text-slate-400 text-xs mb-1">Demo: OTP sent to {phone}</div>
          <div className="text-emerald-300 font-mono text-4xl font-bold tracking-widest">{generatedOtp}</div>
          <div className="text-slate-500 text-xs mt-1">Expires in 5 minutes · Stored as: <code className="text-violet-300">SET otp:{phone} {generatedOtp} EX 300</code></div>
        </div>
      )}

      {/* Verify */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Verify OTP</div>
        <div className="flex gap-2">
          <input value={otpInput} onChange={e => setOtpInput(e.target.value)} placeholder="Enter 6-digit OTP"
            maxLength={6}
            className="flex-1 bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm font-mono tracking-widest text-center focus:outline-none focus:border-violet-500" />
          <button onClick={verify} disabled={loading === 'verify' || !otpInput}
            className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium text-sm">
            {loading === 'verify' ? '…' : 'Verify'}
          </button>
        </div>

        {result && (
          <div className={`mt-3 p-3 rounded-lg text-sm font-medium ${result.verified ? 'bg-emerald-900/40 text-emerald-300 border border-emerald-700/50' : 'bg-red-900/40 text-red-300 border border-red-700/50'}`}>
            {result.verified ? '✅ OTP Verified! Key auto-deleted (GETDEL prevents replay)' : `❌ ${result.error} ${result.attemptsLeft !== undefined ? `(${result.attemptsLeft} left)` : ''}`}
          </div>
        )}
      </div>

      {/* Status */}
      {status && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Key Status</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">OTP Active</div>
              <div className={`font-bold ${status.active ? 'text-emerald-400' : 'text-red-400'}`}>{status.active ? `Yes (${status.expiresIn}s left)` : 'No / Expired'}</div>
            </div>
            <div className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">Failed Attempts</div>
              <div className={`font-bold ${status.attemptsFailed > 0 ? 'text-orange-400' : 'text-slate-300'}`}>{status.attemptsFailed} / 5</div>
            </div>
          </div>
        </div>
      )}

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Valkey Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Generate an OTP to see commands…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-slate-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
