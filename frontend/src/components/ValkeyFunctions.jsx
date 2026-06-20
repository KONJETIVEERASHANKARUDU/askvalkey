import { useState, useEffect } from 'react';

const FUNCS = [
  { name: 'myfunc_hello', args: '', desc: 'Returns "Hello from Valkey Functions!"', placeholder: 'no args' },
  { name: 'myfunc_counter', args: '', desc: 'Increments counter:myfunc each call', placeholder: 'no args' },
  { name: 'myfunc_setnx_ttl', args: 'mykey myvalue 60', desc: 'SET if not exists with TTL', placeholder: 'key value ttl' },
];

export default function ValkeyFunctions() {
  const [libraries, setLibraries] = useState([]);
  const [stats, setStats] = useState(null);
  const [funcArgs, setFuncArgs] = useState({});
  const [results, setResults] = useState({});
  const [log, setLog] = useState([]);
  const [loaded, setLoaded] = useState(false);

  async function loadLibrary() {
    const r = await fetch('/api/functions/load', { method: 'POST' }).then(r => r.json());
    setLog(l => [{ cmd: r.command || 'FUNCTION LOAD', result: r.result || r.error, ts: Date.now() }, ...l.slice(0, 7)]);
    if (!r.error) { setLoaded(true); listLibraries(); loadStats(); }
    else alert(r.error);
  }

  async function listLibraries() {
    const r = await fetch('/api/functions/list').then(r => r.json());
    setLibraries(r.libraries || []);
    setLog(l => [{ cmd: 'FUNCTION LIST', result: `${r.libraries?.length || 0} libraries`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function loadStats() {
    const r = await fetch('/api/functions/stats').then(r => r.json());
    setStats(r.stats);
  }

  async function fcall(fn, args) {
    const r = await fetch(`/api/functions/fcall/${fn}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ args: args ? args.split(' ') : [] }),
    }).then(r => r.json());
    setResults(prev => ({ ...prev, [fn]: r }));
    setLog(l => [{ cmd: r.command || `FCALL ${fn}`, result: JSON.stringify(r.result ?? r.error), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function deleteLibrary() {
    const r = await fetch('/api/functions/delete', { method: 'DELETE' }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.result || r.error, ts: Date.now() }, ...l.slice(0, 7)]);
    setLibraries([]);
    setLoaded(false);
  }

  useEffect(() => { listLibraries(); loadStats(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔀 Valkey Functions</h2>
        <p className="text-slate-400 text-xs">FUNCTION LOAD · FUNCTION LIST · FCALL · FUNCTION DELETE · FUNCTION STATS — Server-side Lua scripting</p>
        <div className="mt-2 bg-yellow-900/30 border border-yellow-700/40 text-yellow-300 text-xs rounded px-3 py-1.5">
          ⚠ Requires Valkey / Redis 7.0+
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        <button onClick={loadLibrary} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-4 py-1.5 rounded-lg">📦 Load Library</button>
        <button onClick={listLibraries} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-4 py-1.5 rounded-lg">↻ List</button>
        <button onClick={deleteLibrary} className="bg-red-700 hover:bg-red-600 text-white text-xs px-4 py-1.5 rounded-lg">🗑 Delete Library</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Library listing */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">FUNCTION LIST</div>
          {libraries.length === 0 && <p className="text-slate-500 text-xs">No libraries loaded. Click "Load Library" above.</p>}
          {libraries.map((lib, i) => (
            <div key={i} className="bg-slate-900 rounded-lg p-3 mb-2">
              <div className="text-violet-300 font-mono font-bold">{lib.library_name}</div>
              <div className="text-slate-400 text-xs">engine: {lib.engine}</div>
              <div className="flex flex-wrap gap-1 mt-1">
                {(lib.functions || []).map(fn => (
                  <span key={fn.name} className="bg-violet-900/40 text-violet-200 text-xs px-2 py-0.5 rounded font-mono">{fn.name}</span>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Stats */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">FUNCTION STATS</div>
          {!stats ? <p className="text-slate-500 text-xs">Loading…</p> : (
            <div className="bg-slate-900 rounded p-3 text-xs font-mono overflow-auto max-h-36 text-slate-300">
              {JSON.stringify(stats, null, 2)}
            </div>
          )}
        </div>
      </div>

      {/* FCALL cards */}
      <div className="grid grid-cols-3 gap-3">
        {FUNCS.map(fn => (
          <div key={fn.name} className="bg-slate-800 rounded-xl border border-violet-700/30 p-4">
            <div className="text-violet-300 font-mono text-xs font-bold mb-0.5">FCALL {fn.name}</div>
            <div className="text-slate-400 text-xs mb-3">{fn.desc}</div>
            <input
              value={funcArgs[fn.name] ?? fn.args}
              onChange={e => setFuncArgs(prev => ({ ...prev, [fn.name]: e.target.value }))}
              placeholder={fn.placeholder}
              className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono mb-2" />
            <button onClick={() => fcall(fn.name, funcArgs[fn.name] ?? fn.args)}
              className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Call</button>
            {results[fn.name] && (
              <div className="mt-2 bg-slate-900 rounded p-2 text-xs">
                <span className="text-emerald-300 font-mono font-bold">{JSON.stringify(results[fn.name].result ?? results[fn.name].error)}</span>
              </div>
            )}
          </div>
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
