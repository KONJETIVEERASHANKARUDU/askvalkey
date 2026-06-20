import { useState, useEffect } from 'react';

const VERSIONS = [1, 2, 3, 4, 5, 6];

export default function Lolwut() {
  const [art, setArt] = useState('');
  const [version, setVersion] = useState('');
  const [latency, setLatency] = useState(null);
  const [serverInfo, setServerInfo] = useState(null);
  const [cmdLog, setCmdLog] = useState([]);

  async function loadLolwut(v) {
    const url = v ? `/api/lolwut/lolwut?version=${v}` : '/api/lolwut/lolwut';
    const r = await fetch(url).then(r => r.json());
    setArt(r.art || r.error || '');
    setCmdLog(l => [{ cmd: r.command, result: 'ASCII art generated', ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function loadLatency() {
    const r = await fetch('/api/lolwut/ping-latency').then(r => r.json());
    setLatency(r);
    setCmdLog(l => [{ cmd: r.command, result: `avg: ${r.latencyUs?.avg}μs`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  async function loadServerInfo() {
    const r = await fetch('/api/lolwut/debug-jmap').then(r => r.json());
    setServerInfo(r.server);
    setCmdLog(l => [{ cmd: r.command, result: `Valkey ${r.server?.version}`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  useEffect(() => {
    loadLolwut('');
    loadLatency();
    loadServerInfo();
  }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🤪 LOLWUT & Debug</h2>
        <p className="text-slate-400 text-xs">LOLWUT · DEBUG OBJECT · PING latency · OBJECT HELP · INFO server</p>
      </div>

      {/* LOLWUT */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">LOLWUT</div>
          <div className="flex gap-1">
            <button onClick={() => { setVersion(''); loadLolwut(''); }}
              className={`text-xs px-2 py-1 rounded font-mono ${!version ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              default
            </button>
            {VERSIONS.map(v => (
              <button key={v} onClick={() => { setVersion(v); loadLolwut(v); }}
                className={`text-xs px-2 py-1 rounded font-mono ${version === v ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
                v{v}
              </button>
            ))}
          </div>
          <button onClick={() => loadLolwut(version)} className="ml-auto bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">↺ Redraw</button>
        </div>
        <pre className="bg-slate-900 rounded-lg p-3 text-emerald-300 text-xs font-mono overflow-x-auto whitespace-pre leading-4 max-h-64">
          {art || 'Loading…'}
        </pre>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* PING Latency */}
        {latency && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-3">PING × 10 Latency (μs)</div>
            <div className="grid grid-cols-3 gap-2 mb-3">
              {[['Min', latency.latencyUs?.min, 'text-emerald-300'], ['Avg', latency.latencyUs?.avg, 'text-yellow-300'], ['Max', latency.latencyUs?.max, 'text-red-300']].map(([l, v, c]) => (
                <div key={l} className="bg-slate-900 rounded p-2 text-center">
                  <div className="text-slate-500 text-xs">{l}</div>
                  <div className={`font-mono font-bold text-lg ${c}`}>{v}</div>
                  <div className="text-slate-500 text-xs">μs</div>
                </div>
              ))}
            </div>
            <div className="flex gap-1 flex-wrap">
              {(latency.samples || []).map((s, i) => (
                <span key={i} className="bg-slate-900 text-emerald-300 font-mono text-xs px-1.5 py-0.5 rounded">{s}μs</span>
              ))}
            </div>
          </div>
        )}

        {/* Server Info */}
        {serverInfo && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Server Info</div>
            <div className="space-y-1.5">
              {Object.entries(serverInfo).filter(([,v]) => v).map(([k, v]) => (
                <div key={k} className="flex justify-between text-xs">
                  <span className="text-slate-400 font-mono">{k}</span>
                  <span className="text-emerald-300 font-mono font-bold">{v}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
