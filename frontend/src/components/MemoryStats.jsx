import { useState, useEffect } from 'react';

function fmtBytes(b) {
  if (!b && b !== 0) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / 1024 / 1024).toFixed(2)} MB`;
}

const ENC_COLORS = { int: 'text-violet-300', embstr: 'text-blue-300', raw: 'text-orange-300', listpack: 'text-emerald-300', hashtable: 'text-red-300', skiplist: 'text-yellow-300', quicklist: 'text-pink-300' };

export default function MemoryStats() {
  const [keys, setKeys] = useState([]);
  const [stats, setStats] = useState(null);
  const [doctor, setDoctor] = useState('');
  const [cmdLog, setCmdLog] = useState([]);
  const [tab, setTab] = useState('keys');

  async function loadKeys() {
    const r = await fetch('/api/memory-stats/bulk').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function seed() {
    await fetch('/api/memory-stats/seed', { method: 'POST' });
    loadKeys();
  }

  async function loadStats() {
    const r = await fetch('/api/memory-stats/stats').then(r => r.json());
    setStats(r.stats || {});
    setCmdLog(l => [{ cmd: 'MEMORY STATS', result: `${Object.keys(r.stats || {}).length} metrics`, ts: Date.now() }, ...l.slice(0, 5)]);
  }

  async function loadDoctor() {
    const r = await fetch('/api/memory-stats/doctor').then(r => r.json());
    setDoctor(r.report || '');
    setCmdLog(l => [{ cmd: 'MEMORY DOCTOR', result: r.report?.slice(0, 60) || '', ts: Date.now() }, ...l.slice(0, 5)]);
  }

  useEffect(() => { loadKeys(); loadStats(); loadDoctor(); }, []);

  const STAT_GROUPS = {
    'Allocator': ['allocator_allocated', 'allocator_active', 'allocator_resident'],
    'Overhead': ['mem_allocator', 'used_memory', 'used_memory_rss', 'used_memory_peak'],
    'Lua': ['used_memory_scripts_eval', 'number_of_cached_scripts'],
    'Replication': ['mem_slaves', 'mem_replication_backlog'],
  };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🧠 Memory Stats</h2>
        <p className="text-slate-400 text-xs">MEMORY USAGE · MEMORY DOCTOR · MEMORY STATS · OBJECT ENCODING</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {['keys','stats','doctor'].map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`text-sm px-4 py-1.5 rounded-lg font-medium transition-colors ${tab === t ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
            {t === 'keys' ? '🔑 Key Usage' : t === 'stats' ? '📊 Stats' : '🩺 Doctor'}
          </button>
        ))}
        <button onClick={seed} className="ml-auto text-sm bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-lg">🌱 Seed</button>
      </div>

      {tab === 'keys' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="grid grid-cols-4 bg-slate-900 px-4 py-2 text-xs text-slate-500 font-semibold uppercase">
            <span>Key</span><span>Bytes</span><span>Type</span><span>Encoding</span>
          </div>
          {keys.length === 0 && <div className="px-4 py-6 text-slate-500 text-xs">Click Seed first</div>}
          {keys.map(k => (
            <div key={k.key} className="grid grid-cols-4 px-4 py-2 border-t border-slate-700/50 hover:bg-slate-700/20">
              <span className="text-slate-300 font-mono text-xs truncate">{k.key}</span>
              <span className="text-emerald-400 font-mono text-xs font-bold">{fmtBytes(k.bytes)}</span>
              <span className="text-slate-400 text-xs">{k.type}</span>
              <span className={`text-xs font-mono font-bold ${ENC_COLORS[k.encoding] || 'text-slate-400'}`}>{k.encoding || '—'}</span>
            </div>
          ))}
          {keys.length > 0 && (
            <div className="bg-slate-900 px-4 py-2 text-xs text-slate-500">
              Total: {fmtBytes(keys.reduce((s, k) => s + (k.bytes || 0), 0))} across {keys.length} keys
            </div>
          )}
        </div>
      )}

      {tab === 'stats' && stats && (
        <div className="grid grid-cols-2 gap-4">
          {Object.entries(STAT_GROUPS).map(([group, fields]) => (
            <div key={group} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
              <div className="text-slate-400 text-xs font-semibold uppercase mb-2">{group}</div>
              {fields.map(f => stats[f] !== undefined && (
                <div key={f} className="flex justify-between text-xs mb-1">
                  <span className="text-slate-400 font-mono truncate mr-2">{f}</span>
                  <span className="text-emerald-300 font-mono font-bold whitespace-nowrap">
                    {typeof stats[f] === 'number' && stats[f] > 1000 ? fmtBytes(stats[f]) : stats[f]}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}

      {tab === 'doctor' && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">MEMORY DOCTOR Report</div>
          <pre className="text-emerald-300 text-sm whitespace-pre-wrap font-mono">{doctor || 'Loading…'}</pre>
        </div>
      )}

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
