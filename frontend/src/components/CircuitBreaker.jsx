import { useState, useEffect } from 'react';

const STATE_COLORS = {
  CLOSED:    'bg-emerald-900/40 border-emerald-700/40 text-emerald-300',
  'HALF-OPEN': 'bg-yellow-900/40 border-yellow-700/40 text-yellow-300',
  OPEN:      'bg-red-900/40 border-red-700/40 text-red-300',
};

const STATE_ICONS = { CLOSED: '✅', 'HALF-OPEN': '⚠️', OPEN: '🔴' };

export default function CircuitBreaker() {
  const [services, setServices] = useState([]);
  const [results, setResults] = useState({});
  const [loading, setLoading] = useState('');

  async function load() {
    const res = await fetch('/api/circuit-breaker/services').then(r => r.json());
    setServices(res.services || []);
  }

  async function call(service, success) {
    setLoading(`${service}-${success}`);
    const res = await fetch('/api/circuit-breaker/call', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ service, success }),
    }).then(r => r.json());
    setLoading('');
    setResults(r => ({ ...r, [service]: res }));
    load();
  }

  async function reset(service) {
    await fetch(`/api/circuit-breaker/reset/${service}`, { method: 'POST' });
    setResults(r => { const n = {...r}; delete n[service]; return n; });
    load();
  }

  useEffect(() => { load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⚡ Circuit Breaker</h2>
        <p className="text-slate-400 text-xs">INCR · EXPIRE · SET EX — Resilience pattern with 3 states</p>
      </div>

      {/* State legend */}
      <div className="grid grid-cols-3 gap-2">
        {[
          ['CLOSED', '✅', 'Normal operation. All calls pass through.', 'border-emerald-700/40 bg-emerald-900/20'],
          ['HALF-OPEN', '⚠️', 'Testing recovery. Limited calls allowed.', 'border-yellow-700/40 bg-yellow-900/20'],
          ['OPEN', '🔴', `Tripped! Requests blocked. Auto-reset in 30s.`, 'border-red-700/40 bg-red-900/20'],
        ].map(([state, icon, desc, cls]) => (
          <div key={state} className={`rounded-lg border p-2 text-xs ${cls}`}>
            <div className="font-bold mb-1">{icon} {state}</div>
            <div className="text-slate-400">{desc}</div>
          </div>
        ))}
      </div>

      {/* Services */}
      {services.map(svc => {
        const res = results[svc.service];
        return (
          <div key={svc.service} className={`bg-slate-800 rounded-xl border p-4 ${svc.state === 'OPEN' ? 'border-red-700/40' : svc.state === 'HALF-OPEN' ? 'border-yellow-700/40' : 'border-slate-700'}`}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <div className="text-white font-medium text-sm">{svc.service}</div>
                <div className="flex gap-2 mt-1 text-xs text-slate-400">
                  <span>Failures: <span className={`font-bold ${svc.failures >= 3 ? 'text-red-400' : 'text-slate-300'}`}>{svc.failures}/{svc.threshold}</span></span>
                  {svc.ttl && <span className="text-orange-400">Resets in {svc.ttl}s</span>}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 rounded border text-xs font-bold ${STATE_COLORS[svc.state] || STATE_COLORS.CLOSED}`}>
                  {STATE_ICONS[svc.state]} {svc.state}
                </span>
                <button onClick={() => reset(svc.service)}
                  className="text-xs text-slate-500 hover:text-slate-300 px-2 py-1 rounded hover:bg-slate-700">
                  Reset
                </button>
              </div>
            </div>

            {/* Failure bar */}
            <div className="h-2 bg-slate-700 rounded-full mb-3">
              <div className={`h-2 rounded-full transition-all ${svc.failures >= svc.threshold ? 'bg-red-500' : svc.failures >= 3 ? 'bg-orange-500' : 'bg-emerald-500'}`}
                style={{ width: `${(svc.failures / svc.threshold) * 100}%` }} />
            </div>

            <div className="flex gap-2">
              <button onClick={() => call(svc.service, false)}
                disabled={!!loading}
                className="flex-1 bg-red-900/40 hover:bg-red-800/60 border border-red-700/50 text-red-300 text-sm py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50">
                ❌ Simulate Failure
              </button>
              <button onClick={() => call(svc.service, true)}
                disabled={!!loading}
                className="flex-1 bg-emerald-900/40 hover:bg-emerald-800/60 border border-emerald-700/50 text-emerald-300 text-sm py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50">
                ✅ Simulate Success
              </button>
            </div>

            {res && (
              <div className={`mt-2 p-2 rounded text-xs font-medium ${res.allowed ? 'bg-emerald-900/30 text-emerald-300' : 'bg-red-900/30 text-red-300'}`}>
                {res.message || (res.allowed ? `✅ Allowed | state: ${res.state}` : `🚫 Blocked | state: ${res.state}`)}
                {res.stateChange && ' ← STATE CHANGE'}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
