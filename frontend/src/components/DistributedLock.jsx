import { useState, useEffect } from 'react';

const RESOURCES = ['room_101', 'room_102', 'room_201', 'room_202', 'conference_hall', 'pool', 'gym'];
const CLIENT_ID = `client_${Math.random().toString(36).slice(2, 8)}`;

export default function DistributedLock() {
  const [locks, setLocks] = useState([]);
  const [selected, setSelected] = useState('room_101');
  const [clientId, setClientId] = useState(CLIENT_ID);
  const [ttl, setTtl] = useState(15);
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [held, setHeld] = useState(new Set());

  const loadAll = async () => {
    try {
      const r = await fetch('/api/lock/all');
      setLocks(await r.json());
    } catch {}
  };

  useEffect(() => { loadAll(); const id = setInterval(loadAll, 2000); return () => clearInterval(id); }, []);

  const acquire = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/lock/acquire', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: selected, clientId, ttl }),
      });
      const d = await r.json();
      setStatus(d);
      if (d.acquired) {
        setHeld((h) => new Set([...h, selected]));
        setHistory((prev) => [{ ...d, time: new Date().toLocaleTimeString(), action: 'ACQUIRE' }, ...prev.slice(0, 14)]);
      } else {
        setHistory((prev) => [{ ...d, time: new Date().toLocaleTimeString(), action: 'FAIL' }, ...prev.slice(0, 14)]);
      }
      await loadAll();
    } catch {}
    setLoading(false);
  };

  const release = async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/lock/release', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ resource: selected, clientId }),
      });
      const d = await r.json();
      setStatus(d);
      if (d.released) {
        setHeld((h) => { const n = new Set(h); n.delete(selected); return n; });
        setHistory((prev) => [{ ...d, time: new Date().toLocaleTimeString(), action: 'RELEASE' }, ...prev.slice(0, 14)]);
      }
      await loadAll();
    } catch {}
    setLoading(false);
  };

  const currentLock = locks.find((l) => l.resource === selected);
  const iHoldIt = currentLock?.holder === clientId;

  const ICONS = {
    room_101: '🛏', room_102: '🛏', room_201: '🛏', room_202: '🛏',
    conference_hall: '🎪', pool: '🏊', gym: '🏋',
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Distributed Lock — Hotel Reservation</h2>
        <p className="text-slate-400 text-sm">Mutual exclusion via <code className="text-emerald-400">SET NX EX</code> + Lua atomic release</p>
      </div>

      {/* Resource grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {RESOURCES.map((r) => {
          const lk = locks.find((l) => l.resource === r);
          const mine = lk?.holder === clientId;
          return (
            <button
              key={r}
              onClick={() => setSelected(r)}
              className={`p-3 rounded-xl text-center transition-all border-2 ${
                selected === r
                  ? 'border-blue-500 bg-blue-900/30'
                  : lk?.locked
                  ? mine ? 'border-emerald-600 bg-emerald-900/20' : 'border-red-700 bg-red-900/20'
                  : 'border-slate-700 bg-slate-800 hover:border-slate-500'
              }`}
            >
              <div className="text-2xl">{ICONS[r]}</div>
              <div className="text-xs text-slate-300 mt-1 truncate">{r.replace('_', '\n')}</div>
              <div className={`text-xs mt-1 font-bold ${lk?.locked ? (mine ? 'text-emerald-400' : 'text-red-400') : 'text-slate-500'}`}>
                {lk?.locked ? (mine ? '🔒 Mine' : `🔴 ${lk.ttl}s`) : '🟢 Free'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Controls */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Your Client ID</label>
            <input value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none" />
          </div>
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Resource: {selected}</label>
            <select value={selected} onChange={(e) => setSelected(e.target.value)} className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
              {RESOURCES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Lock TTL: {ttl}s</label>
            <input type="range" min="5" max="60" step="5" value={ttl} onChange={(e) => setTtl(parseInt(e.target.value))} className="w-full accent-emerald-500" />
          </div>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={acquire}
            disabled={loading || iHoldIt}
            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-medium"
          >
            🔒 Acquire Lock
          </button>
          <button
            onClick={release}
            disabled={loading || !iHoldIt}
            className="bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-medium"
          >
            🔓 Release Lock
          </button>
        </div>
      </div>

      {/* Status */}
      {status && (
        <div className={`rounded-xl p-4 border ${
          status.acquired || status.released
            ? 'bg-emerald-900/30 border-emerald-700 text-emerald-300'
            : 'bg-red-900/30 border-red-700 text-red-300'
        }`}>
          {status.acquired && `✅ Lock acquired on ${status.resource} for ${status.ttl}s`}
          {status.released && `🔓 Lock released on ${status.resource}`}
          {!status.acquired && !status.released && status.holder && (
            <span>🚫 Lock held by <strong>{status.holder}</strong> — {status.remaining}s remaining</span>
          )}
          {!status.acquired && !status.released && !status.holder && status.reason && (
            <span>⚠ {status.reason}</span>
          )}
        </div>
      )}

      {/* Event log */}
      {history.length > 0 && (
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="text-slate-300 text-sm font-semibold">Lock Event Log</h3>
          </div>
          <div className="divide-y divide-slate-700 max-h-48 overflow-y-auto">
            {history.map((h, i) => (
              <div key={i} className="flex items-center gap-3 px-4 py-2 text-sm">
                <span className="text-slate-500 text-xs w-16">{h.time}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  h.action === 'ACQUIRE' ? 'bg-emerald-900 text-emerald-300'
                  : h.action === 'RELEASE' ? 'bg-blue-900 text-blue-300'
                  : 'bg-red-900 text-red-300'
                }`}>{h.action}</span>
                <span className="text-slate-400">{h.resource}</span>
                {h.ttl && <span className="text-slate-500 text-xs">TTL {h.ttl}s</span>}
                {h.holder && h.action === 'FAIL' && <span className="text-slate-500 text-xs">blocked by {h.holder}</span>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Valkey command */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-2">Valkey Commands</h3>
        <div className="space-y-2 font-mono text-sm">
          <div className="flex gap-3 items-start">
            <span className="text-emerald-400 shrink-0">Acquire:</span>
            <span className="text-slate-400">SET lock:{selected} "{clientId}" EX {ttl} NX</span>
          </div>
          <div className="flex gap-3 items-start">
            <span className="text-red-400 shrink-0">Release:</span>
            <span className="text-slate-400">EVAL "if GET(key)==argv then DEL(key) end" 1 lock:{selected} "{clientId}"</span>
          </div>
          <div className="text-slate-500 text-xs">SET NX = "Set if Not eXists" — atomic check-and-set, prevents race conditions</div>
        </div>
      </div>
    </div>
  );
}
