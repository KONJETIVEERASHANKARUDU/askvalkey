import { useState, useEffect } from 'react';

const SET_COLORS = { backend: 'bg-violet-900/40 border-violet-700/50', frontend: 'bg-blue-900/40 border-blue-700/50', devops: 'bg-emerald-900/40 border-emerald-700/50', mobile: 'bg-orange-900/40 border-orange-700/50' };
const SETS = ['backend', 'frontend', 'devops', 'mobile'];

export default function SetAlgebra() {
  const [members, setMembers] = useState({});
  const [selectedSets, setSelectedSets] = useState(['backend', 'frontend']);
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);

  async function loadAll() {
    const r = await fetch('/api/set-algebra/members').then(r => r.json());
    setMembers(r.sets || {});
  }

  async function seed() {
    await fetch('/api/set-algebra/seed', { method: 'POST' });
    loadAll();
  }

  function toggleSet(s) {
    setSelectedSets(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  }

  async function runOp(op) {
    const keys = selectedSets.map(s => `salg:${s}`);
    let r;
    if (op === 'sdiff') {
      r = await fetch(`/api/set-algebra/sdiff?sets=${keys.join(',')}`).then(r => r.json());
    } else if (op === 'sdiffstore') {
      r = await fetch('/api/set-algebra/sdiffstore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sets: keys }) }).then(r => r.json());
    } else if (op === 'sinterstore') {
      r = await fetch('/api/set-algebra/sinterstore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sets: keys }) }).then(r => r.json());
    } else if (op === 'sunionstore') {
      r = await fetch('/api/set-algebra/sunionstore', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ sets: keys }) }).then(r => r.json());
    }
    setResult({ op, ...r });
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.result ?? r.members ?? r.moved), ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function smove() {
    const r = await fetch('/api/set-algebra/smove', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: `salg:${selectedSets[0] || 'backend'}`, dest: `salg:${selectedSets[1] || 'frontend'}`, member: 'eve' }),
    }).then(r => r.json());
    setResult({ op: 'smove', ...r });
    setLog(l => [{ cmd: r.command, result: r.moved ? 'moved' : 'not found', ts: Date.now() }, ...l.slice(0, 6)]);
    loadAll();
  }

  useEffect(() => { seed(); }, []);

  const OP_BTNS = [
    { op: 'sdiff', label: 'SDIFF', color: 'bg-red-800/50 hover:bg-red-700/70 text-red-200', desc: 'In A but not B' },
    { op: 'sdiffstore', label: 'SDIFFSTORE', color: 'bg-orange-800/50 hover:bg-orange-700/70 text-orange-200', desc: 'Store diff result' },
    { op: 'sinterstore', label: 'SINTERSTORE', color: 'bg-violet-800/50 hover:bg-violet-700/70 text-violet-200', desc: 'Store intersection' },
    { op: 'sunionstore', label: 'SUNIONSTORE', color: 'bg-emerald-800/50 hover:bg-emerald-700/70 text-emerald-200', desc: 'Store union' },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🧮 Set Algebra</h2>
        <p className="text-slate-400 text-xs">SDIFF · SDIFFSTORE · SINTERSTORE · SUNIONSTORE · SMOVE — Set operations with storage</p>
      </div>

      {/* Set selector */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Select sets to operate on</div>
        <div className="grid grid-cols-4 gap-3">
          {SETS.map(s => (
            <div key={s} onClick={() => toggleSet(s)}
              className={`rounded-xl border p-3 cursor-pointer transition-all ${SET_COLORS[s]} ${selectedSets.includes(s) ? 'ring-2 ring-white/30' : 'opacity-50'}`}>
              <div className="text-sm font-semibold capitalize">{s}</div>
              <div className="flex flex-wrap gap-1 mt-1">
                {(members[s] || []).map(m => (
                  <span key={m} className="bg-slate-900/60 text-xs px-1.5 py-0.5 rounded font-mono">{m}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="text-slate-500 text-xs mt-2">Selected: {selectedSets.join(', ') || 'none'}</div>
      </div>

      {/* Operations */}
      <div className="grid grid-cols-4 gap-2">
        {OP_BTNS.map(btn => (
          <button key={btn.op} onClick={() => runOp(btn.op)}
            className={`${btn.color} rounded-xl p-3 text-left border border-white/5 transition-colors`}>
            <div className="font-mono text-xs font-bold">{btn.label}</div>
            <div className="text-xs opacity-70 mt-0.5">{btn.desc}</div>
          </button>
        ))}
      </div>
      <button onClick={smove}
        className="bg-blue-800/50 hover:bg-blue-700/70 text-blue-200 rounded-xl p-3 text-left border border-white/5 transition-colors w-full">
        <div className="font-mono text-xs font-bold">SMOVE {selectedSets[0] || '?'} → {selectedSets[1] || '?'}</div>
        <div className="text-xs opacity-70">Atomically move member 'eve' between sets</div>
      </button>

      {/* Result */}
      {result && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-xs font-bold mb-2">{result.command}</div>
          <div className="flex flex-wrap gap-1.5">
            {(result.result || result.members || []).map((m, i) => (
              <span key={i} className="bg-emerald-900/40 border border-emerald-700/40 text-emerald-300 font-mono text-xs px-2 py-1 rounded">{m}</span>
            ))}
            {result.moved !== undefined && (
              <span className={`font-bold text-sm ${result.moved ? 'text-emerald-300' : 'text-red-400'}`}>{result.moved ? '✓ Moved' : '✗ Not found'}</span>
            )}
            {result.stored !== undefined && <span className="text-slate-400 text-xs">{result.stored} members stored</span>}
          </div>
          {result.meaning && <div className="text-slate-400 text-xs mt-2">{result.meaning}</div>}
        </div>
      )}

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
