import { useState, useEffect } from 'react';

const SCRIPTS = [
  { id: 'ratelimit', name: 'Rate Limiter', color: 'violet', desc: 'Atomic INCR + EXPIRE, no race condition' },
  { id: 'leaderboard', name: 'Leaderboard Update', color: 'blue', desc: 'ZINCRBY + ZREVRANK in one trip' },
  { id: 'cas', name: 'Compare-And-Swap', color: 'emerald', desc: 'Atomic CAS without WATCH/MULTI' },
  { id: 'counter', name: 'Capped Counter', color: 'orange', desc: 'Increment only if below cap' },
];

export default function LuaScripts() {
  const [scripts, setScripts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [sha, setSha] = useState('');
  const [cmdLog, setCmdLog] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/lua/scripts').then(r => r.json()).then(d => setScripts(d.scripts || []));
  }, []);

  async function runEval(id) {
    setLoading(true);
    const r = await fetch(`/api/lua/eval/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json());
    setResult(r);
    setCmdLog(l => [{ cmd: `EVAL ${r.script}`, result: JSON.stringify(r.result), ts: Date.now() }, ...l.slice(0, 6)]);
    setLoading(false);
  }

  async function loadScript(id) {
    const r = await fetch(`/api/lua/load/${id}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json());
    setSha(r.sha || '');
    setCmdLog(l => [{ cmd: r.command, result: `SHA: ${r.sha}`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function runEvalsha() {
    if (!sha) return;
    const r = await fetch('/api/lua/evalsha', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sha }),
    }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command || `EVALSHA ${sha}`, result: JSON.stringify(r.result || r.error), ts: Date.now() }, ...l.slice(0, 6)]);
  }

  const colorMap = { violet: 'bg-violet-900/40 border-violet-700/50', blue: 'bg-blue-900/40 border-blue-700/50', emerald: 'bg-emerald-900/40 border-emerald-700/50', orange: 'bg-orange-900/40 border-orange-700/50' };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📜 Lua Scripts</h2>
        <p className="text-slate-400 text-xs">EVAL · EVALSHA · SCRIPT LOAD — Server-side atomic logic, zero round-trips</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        {(scripts.length ? scripts : SCRIPTS).map(s => (
          <div key={s.id} className={`rounded-xl border p-4 cursor-pointer transition-all ${colorMap[s.color || 'violet']} ${selected === s.id ? 'ring-2 ring-violet-400' : ''}`}
            onClick={() => setSelected(s.id)}>
            <div className="text-white font-semibold text-sm mb-1">{s.name}</div>
            <div className="text-slate-400 text-xs mb-3">{s.desc || s.description}</div>
            {s.code && (
              <pre className="bg-slate-900/60 rounded p-2 text-xs text-emerald-300 font-mono overflow-x-auto whitespace-pre-wrap">{s.code}</pre>
            )}
            <div className="flex gap-2 mt-3">
              <button onClick={e => { e.stopPropagation(); runEval(s.id); }}
                className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1 rounded-lg font-medium">
                EVAL
              </button>
              <button onClick={e => { e.stopPropagation(); loadScript(s.id); }}
                className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1 rounded-lg">
                SCRIPT LOAD
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* EVALSHA */}
      {sha && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">EVALSHA</div>
          <div className="flex gap-2 items-center">
            <input value={sha} readOnly className="flex-1 bg-slate-900 border border-slate-600 text-emerald-300 font-mono text-xs rounded px-2 py-1.5" />
            <button onClick={runEvalsha} className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-3 py-1.5 rounded-lg">EVALSHA</button>
          </div>
          <div className="text-slate-500 text-xs mt-1">SHA cached server-side — no script resend needed</div>
        </div>
      )}

      {result && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Last Result</div>
          <div className="text-emerald-300 font-mono text-sm font-bold">{JSON.stringify(result.result)}</div>
          <div className="text-slate-500 text-xs mt-1">{result.script}</div>
        </div>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Click EVAL on a script to run it…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300 truncate">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
