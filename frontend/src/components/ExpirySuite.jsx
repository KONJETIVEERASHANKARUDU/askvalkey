import { useState, useEffect } from 'react';

const DEMO_KEYS = ['exp:short', 'exp:medium', 'exp:long', 'exp:persist', 'exp:ms'];

function ttlBar(ttl, maxTtl = 3600) {
  if (ttl < 0) return null;
  const pct = Math.min(100, (ttl / maxTtl) * 100);
  const color = pct > 66 ? 'bg-emerald-500' : pct > 33 ? 'bg-yellow-500' : 'bg-red-500';
  return <div className={`${color} h-full rounded-full transition-all`} style={{ width: `${pct}%` }} />;
}

export default function ExpirySuite() {
  const [keys, setKeys] = useState([]);
  const [selected, setSelected] = useState('exp:short');
  const [expiretimeResult, setExpiretimeResult] = useState(null);
  const [futureSec, setFutureSec] = useState('60');
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/expiry/seed', { method: 'POST' });
    loadAll();
  }

  async function loadAll() {
    const r = await fetch('/api/expiry/all').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function loadExpiretimes() {
    const r = await fetch(`/api/expiry/expiretime?key=${selected}`).then(r => r.json());
    setExpiretimeResult(r);
    setLog(l => [{ cmd: r.commands?.join(' | ') || 'EXPIRETIME', res: `expiretime=${r.expiretime} pttl=${r.pttl}ms`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function expireat() {
    const ts = Math.floor(Date.now() / 1000) + Number(futureSec);
    const r = await fetch('/api/expiry/expireat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: selected, timestamp: ts }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, res: `set=${r.set} ttl=${r.ttl}s`, ts: Date.now() }, ...l.slice(0, 7)]);
    loadAll();
  }

  async function pexpireat() {
    const pts = Date.now() + Number(futureSec) * 1000;
    const r = await fetch('/api/expiry/pexpireat', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: selected, pxtimestamp: pts }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, res: `set=${r.set} pttl=${r.pttl}ms`, ts: Date.now() }, ...l.slice(0, 7)]);
    loadAll();
  }

  async function persist() {
    const r = await fetch('/api/expiry/persist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: selected }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, res: `removed=${r.removed} ttl=${r.ttl}`, ts: Date.now() }, ...l.slice(0, 7)]);
    loadAll();
  }

  useEffect(() => { seed(); const id = setInterval(loadAll, 3000); return () => clearInterval(id); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⏰ Expiry Suite</h2>
        <p className="text-slate-400 text-xs">EXPIREAT · PEXPIREAT · EXPIRETIME · PEXPIRETIME · PERSIST · PTTL — Full expiry control</p>
      </div>

      {/* Key TTL overview */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Key TTL Status (auto-refresh)</div>
          <div className="flex gap-2">
            <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">↺ Reseed</button>
            <button onClick={loadAll} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">↻</button>
          </div>
        </div>
        <div className="space-y-3">
          {keys.map(k => (
            <div key={k.key} onClick={() => setSelected(k.key)}
              className={`bg-slate-900 rounded-lg p-3 cursor-pointer border transition-colors ${selected === k.key ? 'border-violet-600 ring-1 ring-violet-500' : 'border-slate-700 hover:border-slate-600'}`}>
              <div className="flex items-center justify-between mb-1.5">
                <div>
                  <span className="font-mono text-xs font-bold text-violet-300">{k.key}</span>
                  <span className="text-slate-400 text-xs ml-2 truncate">"{String(k.value || '').slice(0, 30)}"</span>
                </div>
                <div className="text-right shrink-0 ml-3">
                  {k.ttl === -1 && <span className="text-slate-400 text-xs font-mono">no expiry</span>}
                  {k.ttl === -2 && <span className="text-red-400 text-xs font-mono">expired/deleted</span>}
                  {k.ttl >= 0 && <span className="text-yellow-300 text-xs font-mono font-bold">{k.ttl}s</span>}
                  {k.pttl > 0 && <span className="text-slate-400 text-xs ml-1">({k.pttl}ms)</span>}
                </div>
              </div>
              {k.ttl >= 0 && (
                <div className="bg-slate-700 rounded-full h-1.5 overflow-hidden">
                  {ttlBar(k.ttl)}
                </div>
              )}
              {k.expiretime > 0 && (
                <div className="text-slate-500 text-xs mt-1">
                  expires at: {new Date(k.expiretime * 1000).toLocaleTimeString()}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Operations */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Operations on <span className="text-violet-300 font-mono">{selected}</span></div>
        <div className="flex gap-2 items-center flex-wrap mb-3">
          <div>
            <div className="text-slate-500 text-xs mb-0.5">+ seconds from now</div>
            <input value={futureSec} onChange={e => setFutureSec(e.target.value)} type="number"
              className="w-24 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
          </div>
          <button onClick={expireat} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg self-end">EXPIREAT</button>
          <button onClick={pexpireat} className="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-1.5 rounded-lg self-end">PEXPIREAT</button>
          <button onClick={persist} className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg self-end">PERSIST</button>
          <button onClick={loadExpiretimes} className="bg-orange-700 hover:bg-orange-600 text-white text-xs px-3 py-1.5 rounded-lg self-end">EXPIRETIME + PTTL</button>
        </div>
        {expiretimeResult && (
          <div className="bg-slate-900 rounded p-3 text-xs grid grid-cols-2 gap-2">
            {[
              { label: 'EXPIRETIME', val: expiretimeResult.expiretime > 0 ? new Date(expiretimeResult.expiretime * 1000).toLocaleString() : String(expiretimeResult.expiretime) },
              { label: 'PEXPIRETIME', val: expiretimeResult.pexpiretime > 0 ? expiretimeResult.pexpiretime + 'ms unix' : String(expiretimeResult.pexpiretime) },
              { label: 'TTL', val: expiretimeResult.ttl + 's' },
              { label: 'PTTL', val: expiretimeResult.pttl + 'ms' },
            ].map(f => (
              <div key={f.label}>
                <span className="text-slate-400">{f.label}: </span>
                <span className="text-violet-300 font-mono font-bold">{f.val}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
