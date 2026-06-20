import { useState, useEffect } from 'react';

export default function RandomFields() {
  const [hrandCount, setHrandCount] = useState('3');
  const [hrandWithValues, setHrandWithValues] = useState(true);
  const [zrandCount, setZrandCount] = useState('3');
  const [zrandWithScores, setZrandWithScores] = useState(true);
  const [srandCount, setSrandCount] = useState('3');
  const [results, setResults] = useState({});
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/random-fields/seed', { method: 'POST' });
  }

  async function hrandfield() {
    const r = await fetch(`/api/random-fields/hrandfield?count=${hrandCount}&withvalues=${hrandWithValues}`).then(r => r.json());
    setResults(prev => ({ ...prev, hrand: r }));
    setLog(l => [{ cmd: r.command, res: JSON.stringify(r.result), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function zrandmember() {
    const r = await fetch(`/api/random-fields/zrandmember?count=${zrandCount}&withscores=${zrandWithScores}`).then(r => r.json());
    setResults(prev => ({ ...prev, zrand: r }));
    setLog(l => [{ cmd: r.command, res: JSON.stringify(r.result), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function srandmember() {
    const r = await fetch(`/api/random-fields/srandmember?count=${srandCount}`).then(r => r.json());
    setResults(prev => ({ ...prev, srand: r }));
    setLog(l => [{ cmd: r.command, res: JSON.stringify(r.result), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function runAll() {
    await Promise.all([hrandfield(), zrandmember(), srandmember()]);
  }

  useEffect(() => { seed().then(runAll); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🎲 Random Fields</h2>
        <p className="text-slate-400 text-xs">HRANDFIELD · ZRANDMEMBER · SRANDMEMBER — Random sampling from data structures</p>
      </div>

      <div className="flex gap-2">
        <button onClick={runAll} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-4 py-1.5 rounded-lg">🎲 Sample All</button>
        <button onClick={seed} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-4 py-1.5 rounded-lg">↺ Reseed</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* HRANDFIELD */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">HRANDFIELD</div>
          <div className="text-slate-400 text-xs mb-3">rnd:profile (hash of user)</div>
          <div className="flex gap-2 mb-2">
            <input value={hrandCount} onChange={e => setHrandCount(e.target.value)} type="number"
              className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={() => setHrandWithValues(!hrandWithValues)}
              className={`text-xs px-2 py-1.5 rounded font-mono ${hrandWithValues ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-400'}`}>WITHVALUES</button>
            <button onClick={hrandfield} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Run</button>
          </div>
          <div className="text-slate-500 text-xs mb-2">Negative count → allow repeats</div>
          <div className="space-y-1 min-h-24">
            {(results.hrand?.result || []).map((item, i) => (
              <div key={i} className="bg-slate-900 rounded px-2 py-1 text-xs">
                {item.field ? (
                  <><span className="text-blue-300 font-mono">{item.field}</span><span className="text-slate-500">: </span><span className="text-yellow-300">{item.value}</span></>
                ) : (
                  <span className="text-blue-300 font-mono">{item}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ZRANDMEMBER */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">ZRANDMEMBER</div>
          <div className="text-slate-400 text-xs mb-3">rnd:scores (zset)</div>
          <div className="flex gap-2 mb-2">
            <input value={zrandCount} onChange={e => setZrandCount(e.target.value)} type="number"
              className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={() => setZrandWithScores(!zrandWithScores)}
              className={`text-xs px-2 py-1.5 rounded font-mono ${zrandWithScores ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-400'}`}>WITHSCORES</button>
            <button onClick={zrandmember} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Run</button>
          </div>
          <div className="space-y-1 min-h-24">
            {(results.zrand?.result || []).map((item, i) => (
              <div key={i} className="bg-slate-900 rounded px-2 py-1 text-xs flex items-center justify-between">
                {item.member ? (
                  <><span className="text-emerald-300 font-mono">{item.member}</span><span className="text-yellow-300 font-bold">{item.score}</span></>
                ) : (
                  <span className="text-emerald-300 font-mono">{item}</span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* SRANDMEMBER */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">SRANDMEMBER</div>
          <div className="text-slate-400 text-xs mb-3">rnd:tags (set)</div>
          <div className="flex gap-2 mb-2">
            <input value={srandCount} onChange={e => setSrandCount(e.target.value)} type="number"
              className="w-20 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" placeholder="-3 for repeats" />
            <button onClick={srandmember} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Run</button>
          </div>
          {results.srand?.note && <div className="text-slate-500 text-xs mb-1">{results.srand.note}</div>}
          <div className="flex flex-wrap gap-1.5 min-h-20">
            {(results.srand?.result || []).map((item, i) => (
              <span key={i} className="bg-pink-900/40 border border-pink-700/40 text-pink-300 font-mono text-xs px-2 py-0.5 rounded">{item}</span>
            ))}
          </div>
        </div>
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
