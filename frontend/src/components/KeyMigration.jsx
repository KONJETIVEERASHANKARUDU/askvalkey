import { useState, useEffect } from 'react';

export default function KeyMigration() {
  const [keys, setKeys] = useState([]);
  const [fromKey, setFromKey] = useState('');
  const [toKey, setToKey] = useState('');
  const [cmdLog, setCmdLog] = useState([]);
  const [dumpInfo, setDumpInfo] = useState(null);

  async function loadKeys() {
    const r = await fetch('/api/key-migration/keys').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function seed() {
    await fetch('/api/key-migration/seed', { method: 'POST' });
    loadKeys();
  }

  async function dump(key) {
    const r = await fetch(`/api/key-migration/dump/${encodeURIComponent(key)}`).then(r => r.json());
    setDumpInfo(r);
    setCmdLog(l => [{ cmd: r.command, result: `${r.serializedBytes} bytes (${r.type})`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function copy() {
    if (!fromKey || !toKey) return;
    const r = await fetch('/api/key-migration/copy', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: fromKey, destination: toKey, replace: true }),
    }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: r.result, ts: Date.now() }, ...l.slice(0, 6)]);
    loadKeys();
  }

  async function rename() {
    if (!fromKey || !toKey) return;
    const r = await fetch('/api/key-migration/rename', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: fromKey, to: toKey }),
    }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: r.ok ? 'OK' : r.error, ts: Date.now() }, ...l.slice(0, 6)]);
    loadKeys();
  }

  async function deleteKey(key) {
    await fetch(`/api/key-migration/key/${encodeURIComponent(key)}`, { method: 'DELETE' });
    loadKeys();
  }

  useEffect(() => { seed(); }, []);

  const typeColors = { string: 'text-violet-300', hash: 'text-blue-300', list: 'text-orange-300', set: 'text-emerald-300', zset: 'text-yellow-300' };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔑 Key Migration</h2>
        <p className="text-slate-400 text-xs">DUMP · RESTORE · COPY · RENAME · DEL — Serialize, copy, move keys</p>
      </div>

      {/* Key list */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-slate-400 text-xs font-semibold uppercase">mig:* Keys</div>
          <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">Reseed</button>
        </div>
        <div className="space-y-1">
          {keys.map(k => (
            <div key={k.key} className={`flex items-center gap-2 p-2 rounded-lg hover:bg-slate-700/30 cursor-pointer ${fromKey === k.key ? 'bg-violet-900/20' : ''}`}
              onClick={() => setFromKey(k.key)}>
              <span className={`text-xs font-bold ${typeColors[k.type] || 'text-slate-400'}`}>{k.type}</span>
              <span className="text-slate-300 font-mono text-xs flex-1">{k.key}</span>
              <span className="text-slate-500 text-xs">{k.ttl === -1 ? '∞' : `${k.ttl}s`}</span>
              <button onClick={e => { e.stopPropagation(); dump(k.key); }} className="text-xs text-slate-500 hover:text-violet-400 px-1.5">DUMP</button>
              <button onClick={e => { e.stopPropagation(); deleteKey(k.key); }} className="text-xs text-slate-600 hover:text-red-400 px-1">✕</button>
            </div>
          ))}
        </div>
      </div>

      {/* COPY / RENAME */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">COPY / RENAME</div>
        <div className="grid grid-cols-2 gap-2 mb-2">
          <div>
            <label className="text-slate-500 text-xs">Source key</label>
            <input value={fromKey} onChange={e => setFromKey(e.target.value)} placeholder="mig:user:1"
              className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs mt-1 font-mono" />
          </div>
          <div>
            <label className="text-slate-500 text-xs">Destination key</label>
            <input value={toKey} onChange={e => setToKey(e.target.value)} placeholder="mig:user:copy"
              className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs mt-1 font-mono" />
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={copy} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-4 py-1.5 rounded-lg">COPY (keeps src)</button>
          <button onClick={rename} className="bg-orange-800/60 hover:bg-orange-700/70 text-orange-200 text-xs px-4 py-1.5 rounded-lg">RENAME (moves src)</button>
        </div>
      </div>

      {/* DUMP result */}
      {dumpInfo && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">DUMP Result</div>
          <div className="grid grid-cols-3 gap-3 text-xs">
            <div className="bg-slate-900 rounded p-2"><div className="text-slate-500">Key</div><div className="text-white font-mono">{dumpInfo.key}</div></div>
            <div className="bg-slate-900 rounded p-2"><div className="text-slate-500">Type</div><div className="text-violet-300 font-bold">{dumpInfo.type}</div></div>
            <div className="bg-slate-900 rounded p-2"><div className="text-slate-500">Serialized</div><div className="text-emerald-300 font-bold">{dumpInfo.serializedBytes} bytes</div></div>
          </div>
          <div className="text-slate-500 text-xs mt-2">{dumpInfo.note}</div>
        </div>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Click DUMP or run COPY/RENAME…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
