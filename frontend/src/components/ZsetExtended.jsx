import { useState, useEffect } from 'react';

export default function ZsetExtended() {
  const [log, setLog] = useState([]);
  const [result, setResult] = useState(null);
  const [lexMin, setLexMin] = useState('[a');
  const [lexMax, setLexMax] = useState('[az');

  async function seed() {
    await fetch('/api/zset-ext/seed', { method: 'POST' });
  }

  async function get(endpoint, label) {
    const r = await fetch(`/api/zset-ext/${endpoint}`).then(r => r.json());
    setResult({ label, ...r });
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.result ?? r.stored ?? r.count ?? ''), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function post(endpoint, body, label) {
    const r = await fetch(`/api/zset-ext/${endpoint}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());
    setResult({ label, ...r });
    setLog(l => [{ cmd: r.command, result: JSON.stringify(r.result ?? r.stored ?? r.count ?? ''), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function lexOps() {
    const [range, count] = await Promise.all([
      fetch(`/api/zset-ext/zrangebylex?min=${encodeURIComponent(lexMin)}&max=${encodeURIComponent(lexMax)}`).then(r => r.json()),
      fetch(`/api/zset-ext/zlexcount?min=${encodeURIComponent(lexMin)}&max=${encodeURIComponent(lexMax)}`).then(r => r.json()),
    ]);
    setResult({ label: 'Lex Range', ...range });
    setLog(l => [
      { cmd: range.command, result: JSON.stringify(range.result), ts: Date.now() },
      { cmd: count.command, result: `count: ${count.count}`, ts: Date.now() - 1 },
      ...l.slice(0, 6),
    ]);
  }

  useEffect(() => { seed(); }, []);

  const OPS = [
    { label: 'ZDIFF', desc: 'Members in A not in B', action: () => get('zdiff', 'ZDIFF') },
    { label: 'ZDIFFSTORE', desc: 'Store diff to new key', action: () => post('zdiffstore', {}, 'ZDIFFSTORE') },
    { label: 'ZUNION WITHSCORES', desc: 'Union with summed scores', action: () => get('zunion', 'ZUNION') },
    { label: 'ZMPOP MIN × 2', desc: 'Pop 2 lowest-score members', action: () => post('zmpop', { count: 2, direction: 'MIN' }, 'ZMPOP MIN') },
    { label: 'ZMPOP MAX × 2', desc: 'Pop 2 highest-score members', action: () => post('zmpop', { count: 2, direction: 'MAX' }, 'ZMPOP MAX') },
  ];

  const COLORS = ['bg-violet-900/40 border-violet-700/50','bg-blue-900/40 border-blue-700/50','bg-emerald-900/40 border-emerald-700/50','bg-orange-900/40 border-orange-700/50','bg-red-900/40 border-red-700/50'];

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📐 ZSet Extended</h2>
        <p className="text-slate-400 text-xs">ZMPOP · ZDIFF · ZDIFFSTORE · ZUNION · ZRANGEBYLEX · ZLEXCOUNT — Advanced sorted set operations</p>
      </div>

      <div className="grid grid-cols-5 gap-2">
        {OPS.map((op, i) => (
          <button key={op.label} onClick={op.action}
            className={`${COLORS[i]} rounded-xl border p-3 text-left transition-all hover:brightness-125`}>
            <div className="font-mono text-xs font-bold text-white mb-1">{op.label}</div>
            <div className="text-xs text-slate-300 opacity-70">{op.desc}</div>
          </button>
        ))}
      </div>

      {/* Lex range */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">ZRANGEBYLEX + ZLEXCOUNT (all score=0 sorted set)</div>
        <div className="flex gap-2 items-center mb-2">
          <input value={lexMin} onChange={e => setLexMin(e.target.value)} placeholder="[a"
            className="w-20 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono" />
          <span className="text-slate-400 text-sm">to</span>
          <input value={lexMax} onChange={e => setLexMax(e.target.value)} placeholder="[az"
            className="w-20 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono" />
          <button onClick={lexOps} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">Run</button>
          <div className="flex gap-1 ml-2">
            {['[a', '[b', '[c'].map(p => (
              <button key={p} onClick={() => { setLexMin(p); setLexMax(p.replace('[', '[')+'\xff'); }}
                className="bg-slate-700 text-slate-300 text-xs px-2 py-1 rounded font-mono hover:bg-slate-600">{p}*</button>
            ))}
          </div>
        </div>
        <div className="text-slate-500 text-xs">Use [char prefix for inclusive, (char for exclusive, - and + for full range</div>
      </div>

      {result && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-xs font-bold mb-2">{result.command}</div>
          <div className="flex flex-wrap gap-1.5">
            {Array.isArray(result.result) && result.result.map((v, i) => (
              <span key={i} className="bg-emerald-900/40 border border-emerald-700/40 text-emerald-300 font-mono text-xs px-2 py-0.5 rounded">{v}</span>
            ))}
            {result.stored !== undefined && <span className="text-emerald-300 font-bold">{result.stored} members stored</span>}
            {result.count !== undefined && <span className="text-emerald-300 font-bold">count: {result.count}</span>}
          </div>
          {result.note && <div className="text-slate-400 text-xs mt-2">{result.note}</div>}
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
