import { useState, useEffect } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

export default function FeatureFlags() {
  const { socket } = useSocket();
  const [flags, setFlags] = useState([]);
  const [checkUser, setCheckUser] = useState('veera');
  const [checkFlag, setCheckFlag] = useState('');
  const [checkResult, setCheckResult] = useState(null);
  const [liveChange, setLiveChange] = useState(null);

  const loadFlags = async () => {
    const r = await fetch('/api/flags/all').catch(() => null);
    if (r?.ok) { const d = await r.json(); setFlags(d.sort((a, b) => a.name.localeCompare(b.name))); }
  };

  useEffect(() => { loadFlags(); }, []);

  // Real-time pub/sub flag invalidation
  useEffect(() => {
    if (!socket) return;
    const handler = (evt) => {
      if (evt.type === 'flag_changed') {
        setLiveChange(evt);
        setTimeout(() => setLiveChange(null), 3000);
        loadFlags();
      }
    };
    socket.on('event', handler);
    return () => socket.off('event', handler);
  }, [socket]);

  const toggle = async (flag, current) => {
    await fetch(`/api/flags/${flag.name}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ enabled: !current }),
    }).catch(() => {});
    await loadFlags();
  };

  const updateRollout = async (flag, rollout) => {
    await fetch(`/api/flags/${flag.name}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rollout: parseInt(rollout) }),
    }).catch(() => {});
    await loadFlags();
  };

  const checkAccess = async () => {
    if (!checkFlag || !checkUser) return;
    const r = await fetch('/api/flags/check', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flag: checkFlag, userId: checkUser }),
    }).catch(() => null);
    if (r?.ok) setCheckResult(await r.json());
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Feature Flags</h2>
        <p className="text-slate-400 text-sm">Real-time config — <code className="text-emerald-400">HSET</code> + <code className="text-emerald-400">PUBLISH</code> invalidation via pub/sub</p>
      </div>

      {liveChange && (
        <div className="bg-violet-900/40 border border-violet-600 rounded-xl px-4 py-2 text-violet-300 text-sm animate-pulse">
          📡 Flag changed via pub/sub: <strong>{liveChange.flag}</strong> → {liveChange.enabled ? 'enabled' : 'disabled'}
        </div>
      )}

      {/* Flags table */}
      <div className="bg-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700">
          <h3 className="text-slate-300 font-semibold">Feature Flags ({flags.length})</h3>
        </div>
        <div className="divide-y divide-slate-700">
          {flags.map((f) => (
            <div key={f.name} className="px-4 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-white font-mono text-sm">{f.name}</span>
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${f.enabled ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
                      {f.enabled ? 'ON' : 'OFF'}
                    </span>
                  </div>
                  <div className="text-slate-500 text-xs mt-0.5">{f.description}</div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {/* Rollout slider */}
                  <div className="text-right w-24">
                    <div className="text-slate-400 text-xs mb-1">Rollout: {f.rollout}%</div>
                    <input type="range" min="0" max="100" step="10" value={f.rollout}
                      onChange={(e) => updateRollout(f, e.target.value)} disabled={!f.enabled}
                      className="w-full accent-violet-500 disabled:opacity-30" />
                  </div>
                  {/* Toggle */}
                  <button onClick={() => toggle(f, f.enabled)}
                    className={`relative w-12 h-6 rounded-full transition-all ${f.enabled ? 'bg-emerald-500' : 'bg-slate-600'}`}>
                    <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${f.enabled ? 'left-6' : 'left-0.5'}`} />
                  </button>
                </div>
              </div>
              {/* Rollout bar */}
              {f.enabled && f.rollout < 100 && (
                <div className="mt-2 h-1 bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-violet-500 rounded-full" style={{ width: `${f.rollout}%` }} />
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Per-user check */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="text-slate-300 font-semibold">Check Flag for User (Rollout %)</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={checkUser} onChange={(e) => setCheckUser(e.target.value)} placeholder="userId" className="bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none w-36" />
          <select value={checkFlag} onChange={(e) => setCheckFlag(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
            <option value="">Select flag…</option>
            {flags.map((f) => <option key={f.name} value={f.name}>{f.name}</option>)}
          </select>
          <button onClick={checkAccess} disabled={!checkFlag || !checkUser} className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium">Check</button>
        </div>
        {checkResult && (
          <div className={`rounded-lg px-4 py-3 text-sm ${checkResult.enabled ? 'bg-emerald-900/40 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
            <strong>{checkUser}</strong> → flag <strong>{checkResult.flag}</strong>: {checkResult.enabled ? '✅ Enabled' : '🚫 Disabled'}
            <span className="ml-2 text-xs opacity-70">({checkResult.reason}, bucket {checkResult.bucket}/100)</span>
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl p-4 font-mono text-xs text-slate-400 space-y-1">
        <div><span className="text-blue-400">Read:</span>   HGETALL flag:dark_mode</div>
        <div><span className="text-emerald-400">Toggle:</span> HSET flag:dark_mode enabled true; PUBLISH askvalkey:events …</div>
        <div className="text-slate-600 pt-1">All connected clients receive the PUBLISH → update UI without a page reload</div>
      </div>
    </div>
  );
}
