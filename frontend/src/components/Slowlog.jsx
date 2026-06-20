import { useState, useEffect } from 'react';

function formatDuration(us) {
  if (us < 1000) return `${us}µs`;
  if (us < 1000000) return `${(us / 1000).toFixed(2)}ms`;
  return `${(us / 1000000).toFixed(3)}s`;
}

export default function Slowlog() {
  const [entries, setEntries] = useState([]);
  const [len, setLen] = useState(null);
  const [count, setCount] = useState(20);
  const [threshold, setThreshold] = useState(10000);
  const [log, setLog] = useState([]);

  async function fetchEntries() {
    const r = await fetch(`/api/slowlog/get?count=${count}`).then(r => r.json());
    setEntries(r.entries || []);
    setLog(l => [{ cmd: r.command, res: `${r.entries?.length} entries`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function fetchLen() {
    const r = await fetch('/api/slowlog/len').then(r => r.json());
    setLen(r.len);
  }

  async function reset() {
    const r = await fetch('/api/slowlog/reset', { method: 'POST' }).then(r => r.json());
    setEntries([]);
    setLen(0);
    setLog(l => [{ cmd: 'SLOWLOG RESET', res: 'ok', ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function configure() {
    const r = await fetch('/api/slowlog/configure', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threshold }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, res: JSON.stringify(r.config), ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function generate() {
    const r = await fetch('/api/slowlog/generate', { method: 'POST' }).then(r => r.json());
    setLog(l => [{ cmd: 'Generate slow ops', res: r.message, ts: Date.now() }, ...l.slice(0, 7)]);
    setTimeout(() => { fetchEntries(); fetchLen(); }, 200);
  }

  useEffect(() => { fetchEntries(); fetchLen(); }, []);

  const maxDur = Math.max(...entries.map(e => e.duration), 1);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🐢 Slowlog</h2>
        <p className="text-slate-400 text-xs">SLOWLOG GET · SLOWLOG LEN · SLOWLOG RESET — Profile slow commands</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">SLOWLOG LEN</div>
          <div className="text-violet-300 font-bold text-4xl">{len ?? '–'}</div>
          <div className="text-slate-500 text-xs mt-1">logged entries</div>
        </div>
        <div className="col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs uppercase mb-2">Controls</div>
          <div className="flex gap-2 flex-wrap">
            <div className="flex gap-1 items-center">
              <span className="text-slate-400 text-xs">count:</span>
              <input value={count} onChange={e => setCount(e.target.value)} type="number"
                className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
              <button onClick={() => { fetchEntries(); fetchLen(); }} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1 rounded-lg">SLOWLOG GET</button>
            </div>
            <div className="flex gap-1 items-center">
              <span className="text-slate-400 text-xs">threshold (µs):</span>
              <input value={threshold} onChange={e => setThreshold(e.target.value)} type="number"
                className="w-20 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
              <button onClick={configure} className="bg-blue-700 hover:bg-blue-600 text-white text-xs px-3 py-1 rounded-lg">Set</button>
            </div>
            <button onClick={generate} className="bg-orange-700 hover:bg-orange-600 text-white text-xs px-3 py-1 rounded-lg">⚡ Generate</button>
            <button onClick={reset} className="bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-1 rounded-lg">Reset</button>
          </div>
        </div>
      </div>

      {/* Slowlog entries */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Slow Commands</div>
        {entries.length === 0 && <p className="text-slate-500 text-xs">No slow commands. Set threshold=0 and click Generate.</p>}
        <div className="space-y-2">
          {entries.map((e, i) => (
            <div key={i} className="bg-slate-900 rounded-lg p-3">
              <div className="flex items-start justify-between gap-3 mb-1">
                <div className="font-mono text-xs text-violet-300 truncate flex-1">{e.command}</div>
                <div className="text-yellow-300 font-bold text-xs shrink-0">{formatDuration(e.duration)}</div>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-slate-700 rounded-full h-1.5 overflow-hidden">
                  <div className="bg-yellow-500 h-full rounded-full" style={{ width: `${(e.duration / maxDur) * 100}%` }} />
                </div>
                <span className="text-slate-500 text-xs shrink-0">{new Date(e.timestamp * 1000).toLocaleTimeString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
