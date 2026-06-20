import { useState, useEffect } from 'react';

const INFO_SECTIONS = ['server', 'clients', 'memory', 'stats', 'replication', 'cpu', 'keyspace'];

export default function ServerConfig() {
  const [info, setInfo] = useState({});
  const [dbsize, setDbsize] = useState(null);
  const [activeSection, setActiveSection] = useState('memory');
  const [config, setConfig] = useState({});
  const [configPattern, setConfigPattern] = useState('maxmemory*');
  const [slowlog, setSlowlog] = useState([]);

  async function loadInfo() {
    const res = await fetch('/api/server-config/info').then(r => r.json());
    setInfo(res.sections || {});
  }

  async function loadDbsize() {
    const res = await fetch('/api/server-config/dbsize').then(r => r.json());
    setDbsize(res);
  }

  async function loadConfig() {
    const res = await fetch(`/api/server-config/config?pattern=${encodeURIComponent(configPattern)}`).then(r => r.json());
    setConfig(res.config || {});
  }

  async function loadSlowlog() {
    const res = await fetch('/api/server-config/slowlog').then(r => r.json());
    setSlowlog(res.entries || []);
  }

  useEffect(() => { loadInfo(); loadDbsize(); loadConfig(); loadSlowlog(); }, []);

  const section = info[activeSection] || {};

  const KEY_HIGHLIGHTS = {
    memory: ['used_memory_human', 'used_memory_peak_human', 'mem_fragmentation_ratio', 'maxmemory_human', 'maxmemory_policy'],
    clients: ['connected_clients', 'blocked_clients', 'tracking_clients'],
    stats: ['total_commands_processed', 'total_connections_received', 'keyspace_hits', 'keyspace_misses', 'expired_keys', 'evicted_keys'],
    server: ['redis_version', 'valkey_version', 'uptime_in_seconds', 'hz', 'tcp_port', 'os'],
    replication: ['role', 'connected_slaves', 'master_repl_offset'],
  };

  const highlights = KEY_HIGHLIGHTS[activeSection] || [];
  const displayKeys = highlights.length ? highlights.filter(k => section[k]) : Object.keys(section).slice(0, 12);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⚙️ Server Config</h2>
        <p className="text-slate-400 text-xs">INFO · CONFIG GET · CONFIG SET · SLOWLOG — Live server introspection</p>
      </div>

      {/* DB Overview */}
      {dbsize && (
        <div className="grid grid-cols-3 gap-3">
          {[
            ['Total Keys', dbsize.keys, 'text-violet-300'],
            ['Memory Used', dbsize.usedMemory, 'text-emerald-300'],
            ['Peak Memory', dbsize.peakMemory, 'text-orange-300'],
          ].map(([label, val, color]) => (
            <div key={label} className="bg-slate-800 rounded-xl border border-slate-700 p-3 text-center">
              <div className="text-slate-500 text-xs mb-1">{label}</div>
              <div className={`font-bold text-xl font-mono ${color}`}>{val}</div>
            </div>
          ))}
        </div>
      )}

      {/* INFO sections */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex flex-wrap gap-1 mb-3">
          {INFO_SECTIONS.map(s => (
            <button key={s} onClick={() => setActiveSection(s)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${activeSection === s ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
              {s}
            </button>
          ))}
          <button onClick={loadInfo} className="ml-auto text-xs text-slate-500 hover:text-slate-300">↺</button>
        </div>
        <div className="text-slate-500 text-xs font-mono mb-2">INFO {activeSection}</div>
        <div className="grid grid-cols-2 gap-2">
          {displayKeys.map(k => (
            <div key={k} className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">{k}</div>
              <div className="text-emerald-300 font-mono text-sm font-medium truncate">{section[k]}</div>
            </div>
          ))}
          {displayKeys.length === 0 && <div className="text-slate-500 text-xs col-span-2">No data for {activeSection}</div>}
        </div>
      </div>

      {/* CONFIG GET */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">CONFIG GET</div>
        <div className="flex gap-2 mb-3">
          {['maxmemory*', 'save', 'hz', 'bind', 'loglevel'].map(p => (
            <button key={p} onClick={() => { setConfigPattern(p); loadConfig(); }}
              className={`px-2 py-1 rounded text-xs font-mono transition-colors ${configPattern === p ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(config).map(([k, v]) => (
            <div key={k} className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">{k}</div>
              <div className="text-blue-300 font-mono text-sm">{v || '(empty)'}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Slowlog */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex justify-between items-center mb-2">
          <div className="text-slate-400 text-xs font-semibold uppercase">SLOWLOG GET 10</div>
          <button onClick={loadSlowlog} className="text-xs text-slate-500 hover:text-slate-300">↺</button>
        </div>
        {slowlog.length === 0 && <p className="text-slate-500 text-xs">No slow queries yet</p>}
        {slowlog.map(e => (
          <div key={e.id} className="bg-slate-900 rounded p-2 mb-1 text-xs">
            <div className="flex gap-3">
              <span className="text-orange-400 font-mono">{e.duration_us}μs</span>
              <span className="text-slate-300 truncate">{e.command}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
