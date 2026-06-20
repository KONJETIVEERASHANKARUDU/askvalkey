import { useState, useEffect } from 'react';

const DEFAULT_KEYS = ['bulk:user:name', 'bulk:user:age', 'bulk:user:city', 'bulk:product:name', 'bulk:product:price'];
const ALL_KEYS = [...DEFAULT_KEYS, 'bulk:cfg:theme', 'bulk:cfg:lang', 'bulk:cfg:tz'];

export default function BulkStrings() {
  const [mgetSelected, setMgetSelected] = useState(DEFAULT_KEYS.slice(0, 3));
  const [mgetResult, setMgetResult] = useState([]);
  const [msetRows, setMsetRows] = useState([{ key: 'bulk:new:key1', val: 'hello' }, { key: 'bulk:new:key2', val: 'world' }]);
  const [msetnxRows, setMsetnxRows] = useState([{ key: 'bulk:nx:first', val: 'A' }, { key: 'bulk:nx:second', val: 'B' }]);
  const [strlenKey, setStrlenKey] = useState('bulk:user:name');
  const [strlenResult, setStrlenResult] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/bulk-strings/seed', { method: 'POST' });
  }

  function toggleMget(k) {
    setMgetSelected(prev => prev.includes(k) ? prev.filter(x => x !== k) : [...prev, k]);
  }

  async function mget() {
    const r = await fetch(`/api/bulk-strings/mget?keys=${mgetSelected.join(',')}`).then(r => r.json());
    setMgetResult(r.results || []);
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.results?.map(x => x?.value ?? null)), ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function mset() {
    const r = await fetch('/api/bulk-strings/mset', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairs: msetRows }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.result, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function msetnx() {
    const r = await fetch('/api/bulk-strings/msetnx', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pairs: msetnxRows }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.set ? '1 (set)' : '0 (skipped — key exists)', ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function strlen() {
    const r = await fetch(`/api/bulk-strings/strlen?key=${strlenKey}`).then(r => r.json());
    setStrlenResult(r);
    setLog(l => [{ cmd: r.command, result: `len=${r.length} "${r.value ?? ''}"`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  useEffect(() => { seed(); }, []);

  function updateRow(rows, setRows, i, field, v) {
    const r = [...rows]; r[i] = { ...r[i], [field]: v }; setRows(r);
  }

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔢 Bulk Strings</h2>
        <p className="text-slate-400 text-xs">MGET · MSET · MSETNX · STRLEN — Atomic multi-key string operations</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* MGET */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">MGET</div>
          <div className="flex flex-wrap gap-1.5 mb-3">
            {ALL_KEYS.map(k => (
              <button key={k} onClick={() => toggleMget(k)}
                className={`text-xs px-2 py-0.5 rounded font-mono border transition-colors ${mgetSelected.includes(k) ? 'bg-violet-700 border-violet-500 text-white' : 'bg-slate-700 border-slate-600 text-slate-400 hover:text-white'}`}>
                {k.replace('bulk:', '')}
              </button>
            ))}
          </div>
          <button onClick={mget} className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg mb-3">MGET {mgetSelected.length} keys</button>
          <div className="space-y-1">
            {mgetResult.map((r, i) => (
              <div key={i} className="bg-slate-900 rounded p-1.5 flex justify-between items-center">
                <span className="font-mono text-xs text-slate-400">{r.key?.replace('bulk:', '')}</span>
                <span className={`font-mono text-xs font-bold ${r.value === null ? 'text-red-400' : 'text-emerald-300'}`}>{r.value ?? '(nil)'}</span>
              </div>
            ))}
          </div>
        </div>

        {/* STRLEN */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">STRLEN</div>
          <div className="flex gap-2 mb-3">
            <select value={strlenKey} onChange={e => setStrlenKey(e.target.value)}
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs">
              {ALL_KEYS.map(k => <option key={k}>{k}</option>)}
            </select>
            <button onClick={strlen} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">STRLEN</button>
          </div>
          {strlenResult && (
            <div className="bg-slate-900 rounded p-3 text-center">
              <div className="text-violet-300 text-4xl font-bold">{strlenResult.length}</div>
              <div className="text-slate-400 text-xs mt-1">characters in "{strlenResult.key?.replace('bulk:', '')}"</div>
              {strlenResult.value && <div className="text-slate-200 font-mono text-sm mt-1">"{strlenResult.value}"</div>}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* MSET */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">MSET <span className="text-slate-400 text-xs">(always overwrites)</span></div>
          {msetRows.map((row, i) => (
            <div key={i} className="flex gap-1.5 mb-1.5">
              <input value={row.key} onChange={e => updateRow(msetRows, setMsetRows, i, 'key', e.target.value)}
                className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs font-mono" />
              <input value={row.val} onChange={e => updateRow(msetRows, setMsetRows, i, 'val', e.target.value)}
                className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
            </div>
          ))}
          <div className="flex gap-2 mt-2">
            <button onClick={() => setMsetRows(r => [...r, { key: '', val: '' }])} className="text-xs text-slate-400 hover:text-white">+ row</button>
            <button onClick={mset} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">MSET All</button>
          </div>
        </div>

        {/* MSETNX */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">MSETNX <span className="text-slate-400 text-xs">(all-or-nothing)</span></div>
          {msetnxRows.map((row, i) => (
            <div key={i} className="flex gap-1.5 mb-1.5">
              <input value={row.key} onChange={e => updateRow(msetnxRows, setMsetnxRows, i, 'key', e.target.value)}
                className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs font-mono" />
              <input value={row.val} onChange={e => updateRow(msetnxRows, setMsetnxRows, i, 'val', e.target.value)}
                className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
            </div>
          ))}
          <button onClick={msetnx} className="w-full bg-orange-700 hover:bg-orange-600 text-white text-xs py-1.5 rounded-lg mt-2">MSETNX (atomic)</button>
          <p className="text-slate-500 text-xs mt-1">Sets all keys only if none exist. One collision → entire op fails.</p>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
