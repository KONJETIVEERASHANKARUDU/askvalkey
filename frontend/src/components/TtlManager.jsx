import { useState, useEffect } from 'react';

const TTL_PRESETS = [10, 30, 60, 300, 3600];

export default function TtlManager() {
  const [keys, setKeys] = useState([]);
  const [newKey, setNewKey] = useState('mykey');
  const [newValue, setNewValue] = useState('hello');
  const [newTtl, setNewTtl] = useState(60);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [log, setLog] = useState([]);

  const addLog = (cmd, result) => setLog(l => [{ cmd, result, ts: Date.now() }, ...l.slice(0, 9)]);

  async function loadAll() {
    const res = await fetch('/api/ttl-manager/all').then(r => r.json());
    setKeys(res.keys || []);
  }

  async function seed() {
    await fetch('/api/ttl-manager/seed', { method: 'POST' });
    addLog('SET demo:session:abc ... EX 1800 | SET demo:cache:weather ... EX 300 | ...', '6 keys seeded');
    loadAll();
  }

  async function setKey() {
    const res = await fetch('/api/ttl-manager/set', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: newKey, value: newValue, ttl: newTtl || undefined }),
    }).then(r => r.json());
    addLog(`SET demo:${newKey} "${newValue}" ${newTtl ? `EX ${newTtl}` : ''}`, `TTL: ${res.ttl === -1 ? '∞' : res.ttl + 's'}`);
    loadAll();
  }

  async function expire(key, seconds) {
    const res = await fetch('/api/ttl-manager/expire', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, seconds }),
    }).then(r => r.json());
    addLog(res.command, `new TTL: ${res.ttl}s`);
    loadAll(); loadDetail(key);
  }

  async function persist(key) {
    const res = await fetch('/api/ttl-manager/persist', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    }).then(r => r.json());
    addLog(res.command, 'TTL removed → persistent');
    loadAll(); loadDetail(key);
  }

  async function deleteKey(key) {
    await fetch(`/api/ttl-manager/key/${key}`, { method: 'DELETE' });
    addLog(`DEL demo:${key}`, 'deleted');
    if (selected === key) setSelected(null);
    loadAll();
  }

  async function loadDetail(key) {
    const res = await fetch(`/api/ttl-manager/ttl/${encodeURIComponent(key)}`).then(r => r.json());
    setDetail(res);
  }

  function selectKey(key) {
    setSelected(key);
    loadDetail(key);
  }

  useEffect(() => { loadAll(); const t = setInterval(loadAll, 2000); return () => clearInterval(t); }, []);

  const ttlColor = ttl => {
    if (ttl === -1) return 'text-slate-400';
    if (ttl < 10) return 'text-red-400';
    if (ttl < 60) return 'text-orange-400';
    if (ttl < 300) return 'text-yellow-400';
    return 'text-emerald-400';
  };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⏳ TTL Manager</h2>
        <p className="text-slate-400 text-xs">EXPIRE · PERSIST · TTL · PTTL · EXPIREAT · OBJECT IDLETIME — Key lifecycle</p>
      </div>

      {/* Create key */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Create Key</div>
        <div className="grid grid-cols-3 gap-2 mb-2">
          <input value={newKey} onChange={e => setNewKey(e.target.value)} placeholder="key name"
            className="bg-slate-700 border border-slate-600 text-white rounded px-2 py-1.5 text-sm" />
          <input value={newValue} onChange={e => setNewValue(e.target.value)} placeholder="value"
            className="bg-slate-700 border border-slate-600 text-white rounded px-2 py-1.5 text-sm" />
          <select value={newTtl} onChange={e => setNewTtl(parseInt(e.target.value))}
            className="bg-slate-700 text-slate-200 border border-slate-600 rounded px-2 py-1.5 text-sm">
            <option value={0}>No TTL</option>
            {TTL_PRESETS.map(t => <option key={t} value={t}>{t}s</option>)}
          </select>
        </div>
        <div className="flex gap-2">
          <button onClick={setKey}
            className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            SET Key
          </button>
          <button onClick={seed}
            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-4 py-1.5 rounded-lg">
            🌱 Seed Demo
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Key list */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 max-h-72 overflow-y-auto">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Keys ({keys.length})</div>
          {keys.length === 0 && <p className="text-slate-500 text-xs">Click Seed Demo</p>}
          {keys.map(k => (
            <div key={k.key} onClick={() => selectKey(k.key)}
              className={`flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer mb-1 transition-colors ${selected === k.key ? 'bg-violet-900/30' : 'hover:bg-slate-700/50'}`}>
              <span className="text-slate-300 text-xs font-mono flex-1 truncate">{k.key}</span>
              <span className={`font-mono text-xs font-bold ${ttlColor(k.ttl)}`}>
                {k.ttl === -1 ? '∞' : k.ttl === -2 ? 'gone' : `${k.ttl}s`}
              </span>
              <button onClick={e => { e.stopPropagation(); deleteKey(k.key); }}
                className="text-slate-600 hover:text-red-400 text-xs">✕</button>
            </div>
          ))}
        </div>

        {/* Key detail + actions */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Key Inspector</div>
          {!detail && <p className="text-slate-500 text-xs">Click a key to inspect</p>}
          {detail && (
            <>
              <div className="grid grid-cols-2 gap-2 mb-3">
                {[
                  ['Key', `demo:${detail.key?.replace('demo:','')}`],
                  ['Type', detail.type],
                  ['TTL', detail.ttl === -1 ? '∞ persistent' : detail.ttl === -2 ? 'expired' : `${detail.ttl}s`],
                  ['PTTL', detail.pttl > 0 ? `${detail.pttl}ms` : '—'],
                  ['Encoding', detail.encoding || 'n/a'],
                  ['Idle', detail.idletime !== null ? `${detail.idletime}s` : 'n/a'],
                ].map(([l, v]) => (
                  <div key={l} className="bg-slate-900 rounded p-1.5">
                    <div className="text-slate-500 text-xs">{l}</div>
                    <div className="text-emerald-300 font-mono text-xs font-bold truncate">{v}</div>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {TTL_PRESETS.map(t => (
                  <button key={t} onClick={() => expire(selected, t)}
                    className="bg-orange-800/50 hover:bg-orange-700/70 text-orange-300 text-xs px-2 py-1 rounded font-mono">
                    EXPIRE {t}s
                  </button>
                ))}
                <button onClick={() => persist(selected)}
                  className="bg-blue-800/50 hover:bg-blue-700/70 text-blue-300 text-xs px-2 py-1 rounded font-bold">
                  PERSIST
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Set or modify keys to see commands…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300 truncate">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
