import { useState, useEffect } from 'react';

export default function ListExtended() {
  const [items, setItems] = useState([]);
  const [log, setLog] = useState([]);
  const [findElem, setFindElem] = useState('alpha');
  const [insertPivot, setInsertPivot] = useState('beta');
  const [insertVal, setInsertVal] = useState('NEW');
  const [insertPos, setInsertPos] = useState('BEFORE');
  const [lposResult, setLposResult] = useState(null);

  async function loadAll() {
    const r = await fetch('/api/list-ext/all').then(r => r.json());
    setItems(r.items || []);
  }

  async function seed() {
    await fetch('/api/list-ext/seed', { method: 'POST' });
    loadAll();
  }

  async function post(endpoint, body) {
    const r = await fetch(`/api/list-ext/${endpoint}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.moved ?? r.result ?? r.newLen ?? r.items ?? ''), ts: Date.now() }, ...l.slice(0, 7)]);
    loadAll();
    return r;
  }

  async function lpos() {
    const r = await fetch(`/api/list-ext/lpos?element=${findElem}&rank=1&count=10`).then(r => r.json());
    setLposResult(r);
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.position), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  useEffect(() => { seed(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📋 List Extended</h2>
        <p className="text-slate-400 text-xs">LPOS · LMOVE · LMPOP · RPOPLPUSH · LINSERT — Advanced list manipulation</p>
      </div>

      {/* List visualizer */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-slate-400 text-xs font-semibold uppercase">lst:tasks ({items.length} items)</div>
          <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">Reset</button>
        </div>
        <div className="flex gap-1.5 flex-wrap">
          {items.map((item, i) => (
            <span key={i} className="bg-violet-900/40 text-violet-200 border border-violet-700/40 rounded px-2 py-1 text-xs font-mono">
              <span className="text-slate-500 mr-1">{i}</span>{item}
            </span>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* LPOS */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">LPOS</div>
          <div className="text-slate-400 text-xs mb-2">Find all positions of element</div>
          <div className="flex gap-2 mb-2">
            <input value={findElem} onChange={e => setFindElem(e.target.value)}
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={lpos} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">Find</button>
          </div>
          {lposResult && (
            <div className="bg-slate-900 rounded p-2 text-xs">
              <div className="text-slate-400 font-mono">{lposResult.command}</div>
              <div className="text-emerald-300 font-bold mt-1">→ {JSON.stringify(lposResult.position)}</div>
            </div>
          )}
        </div>

        {/* LINSERT */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">LINSERT</div>
          <div className="text-slate-400 text-xs mb-2">Insert relative to pivot</div>
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            <select value={insertPos} onChange={e => setInsertPos(e.target.value)}
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs">
              <option>BEFORE</option><option>AFTER</option>
            </select>
            <input value={insertPivot} onChange={e => setInsertPivot(e.target.value)} placeholder="pivot"
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <input value={insertVal} onChange={e => setInsertVal(e.target.value)} placeholder="value"
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
          </div>
          <button onClick={() => post('linsert', { pivot: insertPivot, value: insertVal, position: insertPos })}
            className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">LINSERT</button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'LMOVE LEFT→RIGHT', desc: 'lst:tasks → lst:processed (atomic)', action: () => post('lmove', { source: 'lst:tasks', dest: 'lst:processed', srcDir: 'LEFT', dstDir: 'RIGHT' }) },
          { label: 'RPOPLPUSH (legacy)', desc: 'Pop right of tasks, push left of backup', action: () => post('rpoplpush', { source: 'lst:tasks', dest: 'lst:backup' }) },
          { label: 'LMPOP LEFT × 2', desc: 'Pop 2 from first non-empty list', action: () => post('lmpop', { keys: ['lst:tasks', 'lst:backup'], direction: 'LEFT', count: 2 }) },
          { label: 'LMPOP RIGHT × 1', desc: 'Pop 1 from right of list', action: () => post('lmpop', { keys: ['lst:tasks'], direction: 'RIGHT', count: 1 }) },
        ].map(btn => (
          <button key={btn.label} onClick={btn.action}
            className="bg-slate-800 border border-slate-700 hover:bg-slate-700 rounded-xl p-3 text-left transition-colors">
            <div className="font-mono text-violet-300 text-xs font-bold">{btn.label}</div>
            <div className="text-slate-400 text-xs mt-0.5">{btn.desc}</div>
          </button>
        ))}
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
