import { useState } from 'react';

export default function RandomSampling() {
  const [results, setResults] = useState({});
  const [cmdLog, setCmdLog] = useState([]);
  const [count, setCount] = useState(3);
  const [seeded, setSeeded] = useState(false);

  async function seed() {
    await fetch('/api/random/seed', { method: 'POST' });
    setSeeded(true);
  }

  async function run(endpoint, label, extra = '') {
    const r = await fetch(`/api/random/${endpoint}`).then(r => r.json());
    setResults(prev => ({ ...prev, [label]: r }));
    const resultStr = Array.isArray(r.result) ? r.result.join(', ') : String(r.result);
    setCmdLog(l => [{ cmd: r.command, result: resultStr, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  const DEMOS = [
    { key: 'srand', label: 'SRANDMEMBER', endpoint: `srandmember?count=${count}`, desc: 'Random members from a Set', color: 'violet' },
    { key: 'zrand', label: 'ZRANDMEMBER', endpoint: `zrandmember?count=${count}&withscores=1`, desc: 'Random members from Sorted Set with scores', color: 'blue' },
    { key: 'hrand', label: 'HRANDFIELD', endpoint: `hrandfield?count=${count}&withvalues=1`, desc: 'Random fields from Hash with values', color: 'emerald' },
    { key: 'randomkey', label: 'RANDOMKEY', endpoint: 'randomkey', desc: 'Random key from entire keyspace', color: 'orange' },
  ];

  const colorMap = {
    violet: 'bg-violet-900/30 border-violet-700/40 text-violet-300',
    blue: 'bg-blue-900/30 border-blue-700/40 text-blue-300',
    emerald: 'bg-emerald-900/30 border-emerald-700/40 text-emerald-300',
    orange: 'bg-orange-900/30 border-orange-700/40 text-orange-300',
  };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🎲 Random Sampling</h2>
        <p className="text-slate-400 text-xs">SRANDMEMBER · ZRANDMEMBER · HRANDFIELD · RANDOMKEY — Non-destructive random access</p>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-slate-400 text-sm">Sample count:</label>
        <select value={count} onChange={e => setCount(parseInt(e.target.value))}
          className="bg-slate-700 text-white border border-slate-600 rounded px-3 py-1 text-sm">
          {[1,2,3,5,-3].map(n => <option key={n} value={n}>{n > 0 ? `${n} unique` : `${Math.abs(n)} (may repeat)`}</option>)}
        </select>
        <button onClick={seed} className={`text-sm px-4 py-1.5 rounded-lg ${seeded ? 'bg-emerald-900/40 text-emerald-400 border border-emerald-700/40' : 'bg-violet-700 hover:bg-violet-600 text-white'}`}>
          {seeded ? '✓ Seeded' : '🌱 Seed Data'}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {DEMOS.map(d => (
          <div key={d.key} className={`rounded-xl border p-4 ${colorMap[d.color]}`}>
            <div className="flex justify-between items-start mb-2">
              <div>
                <div className="font-bold text-sm font-mono">{d.label}</div>
                <div className="text-xs opacity-70 mt-0.5">{d.desc}</div>
              </div>
              <button onClick={() => run(d.endpoint, d.key)}
                className="bg-slate-700/70 hover:bg-slate-600 text-slate-200 text-xs px-3 py-1.5 rounded-lg shrink-0 ml-2">
                Sample
              </button>
            </div>
            {results[d.key] && (
              <div className="bg-slate-900/60 rounded p-2 mt-2">
                <div className="text-xs opacity-60 font-mono mb-1">{results[d.key].command}</div>
                <div className="font-mono text-xs font-bold">
                  {Array.isArray(results[d.key].result)
                    ? results[d.key].result.map((v, i) => <span key={i} className="inline-block bg-slate-800 rounded px-1.5 py-0.5 mr-1 mb-1">{v}</span>)
                    : <span className="text-emerald-300">{String(results[d.key].result)}{results[d.key].type ? ` (${results[d.key].type})` : ''}</span>
                  }
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Seed data then click Sample on any card…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
