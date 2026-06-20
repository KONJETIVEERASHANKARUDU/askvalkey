import { useState, useEffect } from 'react';

export default function LatencyMonitor() {
  const [latest, setLatest] = useState([]);
  const [histogram, setHistogram] = useState([]);
  const [history, setHistory] = useState(null);
  const [log, setLog] = useState([]);
  const [triggering, setTriggering] = useState(false);

  async function loadLatest() {
    const r = await fetch('/api/latency/latest').then(r => r.json());
    setLatest(r.events || []);
  }

  async function loadHistogram() {
    const r = await fetch('/api/latency/ping-histogram').then(r => r.json());
    setHistogram(r.buckets || []);
  }

  async function loadHistory(event) {
    const r = await fetch(`/api/latency/history/${event}`).then(r => r.json());
    setHistory(r);
  }

  async function reset() {
    const r = await fetch('/api/latency/reset', { method: 'POST' }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.reset, ts: Date.now() }, ...l.slice(0, 6)]);
    setLatest([]);
    setHistory(null);
  }

  async function trigger() {
    setTriggering(true);
    const r = await fetch('/api/latency/trigger', { method: 'POST' }).then(r => r.json());
    setLog(l => [{ cmd: 'LATENCY TRIGGER', result: r.message, ts: Date.now() }, ...l.slice(0, 6)]);
    setTimeout(() => { loadLatest(); setTriggering(false); }, 500);
  }

  const maxBucket = Math.max(...histogram.map(b => b.count), 1);

  useEffect(() => { loadLatest(); loadHistogram(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📡 Latency Monitor</h2>
        <p className="text-slate-400 text-xs">LATENCY LATEST · LATENCY HISTORY · LATENCY RESET — Built-in latency profiling</p>
      </div>

      {/* Controls */}
      <div className="flex gap-2">
        <button onClick={loadLatest} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">↻ Refresh</button>
        <button onClick={trigger} disabled={triggering}
          className="bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded-lg">
          {triggering ? 'Running…' : '⚡ Trigger Events'}
        </button>
        <button onClick={reset} className="bg-red-700 hover:bg-red-600 text-white text-xs px-3 py-1.5 rounded-lg">🗑 Reset</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* LATENCY LATEST */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-3">LATENCY LATEST</div>
          {latest.length === 0 && <p className="text-slate-500 text-xs">No events. Click "Trigger Events" first.</p>}
          <div className="space-y-1.5">
            {latest.map((ev, i) => (
              <div key={i} onClick={() => loadHistory(ev.event)}
                className="bg-slate-900 hover:bg-slate-700/50 cursor-pointer rounded p-2 flex items-center justify-between transition-colors">
                <div>
                  <span className="font-mono text-xs text-violet-300">{ev.event}</span>
                  <span className="text-slate-500 text-xs ml-2">{new Date(ev.latest * 1000).toLocaleTimeString()}</span>
                </div>
                <div className="text-right">
                  <span className="text-white text-xs font-bold">{ev.latency}ms</span>
                  <div className="text-slate-400 text-xs">max: {ev.max}ms</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* History or Histogram */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          {history ? (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="text-slate-400 text-xs font-semibold uppercase">LATENCY HISTORY: {history.event}</div>
                <button onClick={() => setHistory(null)} className="text-slate-500 text-xs hover:text-slate-300">← Back</button>
              </div>
              <div className="space-y-1">
                {(history.history || []).map((h, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <span className="text-slate-500 text-xs w-32">{new Date(h.timestamp * 1000).toLocaleTimeString()}</span>
                    <div className="flex-1 bg-slate-700 rounded-full h-2 overflow-hidden">
                      <div className="bg-violet-500 h-full rounded-full" style={{ width: `${Math.min(100, h.latency * 2)}%` }} />
                    </div>
                    <span className="text-violet-300 text-xs font-mono w-12 text-right">{h.latency}ms</span>
                  </div>
                ))}
                {!history.history?.length && <p className="text-slate-500 text-xs">No history</p>}
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between mb-3">
                <div className="text-slate-400 text-xs font-semibold uppercase">PING Histogram (20 samples)</div>
                <button onClick={loadHistogram} className="text-slate-500 text-xs hover:text-slate-300">↻</button>
              </div>
              <div className="flex items-end gap-1 h-24">
                {histogram.map((b, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                    <div className="text-slate-400 text-xs">{b.count || ''}</div>
                    <div className="w-full bg-violet-600 rounded-t transition-all"
                      style={{ height: `${Math.round((b.count / maxBucket) * 80)}px`, minHeight: b.count > 0 ? 4 : 0 }} />
                    <div className="text-slate-500 text-xs" style={{ fontSize: 9 }}>{b.bucket}</div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {JSON.stringify(l.result)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
