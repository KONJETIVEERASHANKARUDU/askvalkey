import { useState } from 'react';

function Bar({ label, ms, max, color }) {
  const pct = max > 0 ? Math.round((ms / max) * 100) : 0;
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-300">{label}</span>
        <span className={`font-bold font-mono ${color}`}>{ms}ms</span>
      </div>
      <div className="h-3 bg-slate-900 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all ${color === 'text-emerald-400' ? 'bg-emerald-500' : color === 'text-red-400' ? 'bg-red-500' : 'bg-violet-500'}`}
          style={{ width: `${pct}%` }} />
      </div>
      <div className="text-slate-500 text-xs mt-0.5">{pct}% of worst</div>
    </div>
  );
}

export default function PipelineDemo() {
  const [seeded, setSeeded] = useState(false);
  const [results, setResults] = useState(null);
  const [running, setRunning] = useState(false);
  const [cmdLog, setCmdLog] = useState([]);

  async function seed() {
    await fetch('/api/pipeline/seed', { method: 'POST' });
    setSeeded(true);
  }

  async function runBenchmark() {
    setRunning(true);
    if (!seeded) await seed();

    const [pipeline, sequential, multi] = await Promise.all([
      fetch('/api/pipeline/pipeline').then(r => r.json()),
      fetch('/api/pipeline/sequential').then(r => r.json()),
      fetch('/api/pipeline/multi').then(r => r.json()),
    ]);

    setResults({ pipeline, sequential, multi });
    setCmdLog([
      { cmd: pipeline.command, result: `${pipeline.durationMs}ms / ${pipeline.roundTrips} round-trip` },
      { cmd: sequential.command, result: `${sequential.durationMs}ms / ${sequential.roundTrips} round-trips` },
      { cmd: multi.command, result: `${multi.durationMs}ms / ${multi.roundTrips} round-trip (atomic)` },
    ]);
    setRunning(false);
  }

  const maxMs = results ? Math.max(results.pipeline.durationMs, results.sequential.durationMs, results.multi.durationMs) : 1;

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⚡ Pipeline Demo</h2>
        <p className="text-slate-400 text-xs">PIPELINE · MULTI/EXEC vs Sequential — Round-trip latency benchmark with 50 keys</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-300 text-sm mb-3">
          Compare <span className="text-emerald-400 font-bold">Pipeline</span> (1 round-trip for N commands) vs{' '}
          <span className="text-red-400 font-bold">Sequential</span> (N round-trips) vs{' '}
          <span className="text-violet-400 font-bold">MULTI/EXEC</span> (atomic pipeline).
        </div>
        <button onClick={runBenchmark} disabled={running}
          className={`text-sm px-6 py-2 rounded-lg font-bold transition-colors ${running ? 'bg-slate-700 text-slate-400 cursor-not-allowed' : 'bg-violet-700 hover:bg-violet-600 text-white'}`}>
          {running ? 'Running…' : '▶ Run Benchmark (50 keys)'}
        </button>
      </div>

      {results && (
        <>
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Pipeline', data: results.pipeline, color: 'text-emerald-400', desc: '1 round-trip' },
              { label: 'MULTI/EXEC', data: results.multi, color: 'text-violet-400', desc: '1 round-trip + atomic' },
              { label: 'Sequential', data: results.sequential, color: 'text-red-400', desc: `${results.sequential.roundTrips} round-trips` },
            ].map(({ label, data, color, desc }) => (
              <div key={label} className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
                <div className="text-slate-400 text-xs uppercase mb-2">{label}</div>
                <div className={`text-4xl font-bold font-mono ${color}`}>{data.durationMs}<span className="text-lg">ms</span></div>
                <div className="text-slate-500 text-xs mt-1">{desc}</div>
                <div className="text-slate-400 text-xs">{data.keysRead} keys read</div>
              </div>
            ))}
          </div>

          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Visual Comparison</div>
            <Bar label={`Pipeline (${results.pipeline.roundTrips} trip)`} ms={results.pipeline.durationMs} max={maxMs} color="text-emerald-400" />
            <Bar label={`MULTI/EXEC (${results.multi.roundTrips} trip, atomic)`} ms={results.multi.durationMs} max={maxMs} color="text-violet-400" />
            <Bar label={`Sequential (${results.sequential.roundTrips} trips)`} ms={results.sequential.durationMs} max={maxMs} color="text-red-400" />
            <div className="mt-3 text-xs text-slate-400 bg-slate-900 rounded p-2">
              💡 Pipeline is <span className="text-emerald-300 font-bold">{(results.sequential.durationMs / Math.max(results.pipeline.durationMs, 1)).toFixed(1)}×</span> faster than sequential for {results.sequential.roundTrips} keys
            </div>
          </div>
        </>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Click Run Benchmark to see all three modes…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-2">
            <div className="font-mono text-xs text-violet-300 whitespace-pre">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
