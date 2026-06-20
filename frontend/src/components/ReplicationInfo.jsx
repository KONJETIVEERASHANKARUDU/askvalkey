import { useState, useEffect } from 'react';

const SECTIONS = [
  { id: 'replication', label: '🔄 Replication', color: 'border-violet-700/50', highlight: ['role', 'connected_slaves', 'master_replid', 'repl_backlog_size'] },
  { id: 'server', label: '🖥 Server', color: 'border-blue-700/50', highlight: ['redis_version', 'valkey_version', 'tcp_port', 'uptime_in_seconds', 'executable', 'os'] },
  { id: 'clients', label: '👥 Clients', color: 'border-emerald-700/50', highlight: ['connected_clients', 'blocked_clients', 'tracking_clients', 'maxclients'] },
  { id: 'stats', label: '📊 Stats', color: 'border-yellow-700/50', highlight: ['total_commands_processed', 'total_connections_received', 'ops_per_sec', 'keyspace_hits', 'keyspace_misses'] },
  { id: 'memory', label: '💾 Memory', color: 'border-orange-700/50', highlight: ['used_memory_human', 'used_memory_peak_human', 'maxmemory_human', 'mem_allocator'] },
];

export default function ReplicationInfo() {
  const [data, setData] = useState({});
  const [activeSection, setActiveSection] = useState('replication');
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);

  async function loadAll() {
    setLoading(true);
    const r = await fetch('/api/replication/all').then(r => r.json());
    setData(r.sections || {});
    setLastUpdate(new Date().toLocaleTimeString());
    setLoading(false);
  }

  useEffect(() => { loadAll(); const id = setInterval(loadAll, 5000); return () => clearInterval(id); }, []);

  const section = SECTIONS.find(s => s.id === activeSection);
  const sectionData = data[activeSection] || {};
  const highlightedKeys = section?.highlight || [];
  const entries = Object.entries(sectionData);
  const highlighted = entries.filter(([k]) => highlightedKeys.includes(k));
  const rest = entries.filter(([k]) => !highlightedKeys.includes(k));

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📡 Replication & Server Info</h2>
        <p className="text-slate-400 text-xs">INFO replication · INFO server · INFO clients · INFO stats · INFO memory — Live dashboard</p>
      </div>

      <div className="flex items-center gap-2">
        <button onClick={loadAll} disabled={loading}
          className="bg-slate-700 hover:bg-slate-600 disabled:opacity-50 text-slate-300 text-xs px-3 py-1.5 rounded-lg">
          {loading ? '…' : '↻'} Refresh
        </button>
        {lastUpdate && <span className="text-slate-500 text-xs">last update: {lastUpdate}</span>}
        <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse ml-1" />
        <span className="text-emerald-400 text-xs">live (5s)</span>
      </div>

      {/* Section tabs */}
      <div className="flex gap-2 flex-wrap">
        {SECTIONS.map(s => (
          <button key={s.id} onClick={() => setActiveSection(s.id)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${activeSection === s.id ? 'bg-violet-700 border-violet-500 text-white' : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'}`}>
            {s.label}
          </button>
        ))}
      </div>

      {/* Highlighted values */}
      {highlighted.length > 0 && (
        <div className={`bg-slate-800 rounded-xl border p-4 ${section?.color || 'border-slate-700'}`}>
          <div className="text-slate-400 text-xs font-semibold uppercase mb-3">INFO {activeSection} — Key Metrics</div>
          <div className="grid grid-cols-3 gap-3">
            {highlighted.map(([k, v]) => (
              <div key={k} className="bg-slate-900 rounded-lg p-3">
                <div className="text-slate-500 text-xs mb-0.5 font-mono">{k}</div>
                <div className="text-violet-300 font-bold font-mono text-sm break-all">{String(v)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Full section data */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Full INFO {activeSection} output</div>
          <button onClick={() => setShowAll(!showAll)}
            className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">
            {showAll ? 'Show highlights' : `Show all (${rest.length})`}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1 max-h-72 overflow-y-auto">
          {(showAll ? entries : rest.slice(0, 20)).map(([k, v]) => (
            <div key={k} className="flex items-start gap-2 py-0.5 border-b border-slate-700/30">
              <span className="text-slate-500 font-mono text-xs w-48 shrink-0 truncate">{k}</span>
              <span className="text-slate-200 font-mono text-xs break-all">{String(v)}</span>
            </div>
          ))}
          {!showAll && rest.length > 20 && (
            <div className="col-span-2 text-slate-500 text-xs text-center pt-1">… {rest.length - 20} more (click "Show all")</div>
          )}
        </div>
      </div>
    </div>
  );
}
