import { useState, useEffect, useRef } from 'react';

const TYPE_COLORS = {
  string: 'bg-violet-900 text-violet-300',
  hash: 'bg-blue-900 text-blue-300',
  zset: 'bg-emerald-900 text-emerald-300',
  list: 'bg-amber-900 text-amber-300',
  set: 'bg-rose-900 text-rose-300',
  none: 'bg-slate-700 text-slate-400',
};

const TTL_COLOR = (ttl) => {
  if (ttl === -1) return 'text-slate-500';
  if (ttl < 60) return 'text-red-400';
  if (ttl < 300) return 'text-amber-400';
  return 'text-emerald-400';
};

function formatTTL(ttl) {
  if (ttl === -1) return '∞';
  if (ttl === -2) return 'expired';
  if (ttl < 60) return `${ttl}s`;
  if (ttl < 3600) return `${Math.floor(ttl / 60)}m`;
  return `${Math.floor(ttl / 3600)}h`;
}

export default function AdminPanel() {
  const [info, setInfo] = useState(null);
  const [keys, setKeys] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const intervalRef = useRef(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [infoRes, keysRes] = await Promise.all([
        fetch('/api/admin/info'),
        fetch('/api/admin/keys'),
      ]);
      setInfo(await infoRes.json());
      setKeys(await keysRes.json());
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    fetchAll();
  }, []);

  useEffect(() => {
    if (autoRefresh) {
      intervalRef.current = setInterval(fetchAll, 3000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
  }, [autoRefresh]);

  const deleteKey = async (key) => {
    if (!window.confirm(`Delete key: ${key}?`)) return;
    await fetch('/api/admin/key', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key }),
    });
    fetchAll();
  };

  const filtered = keys.filter((k) => k.key.toLowerCase().includes(filter.toLowerCase()));

  const grouped = filtered.reduce((acc, k) => {
    const prefix = k.key.split(':')[0];
    if (!acc[prefix]) acc[prefix] = [];
    acc[prefix].push(k);
    return acc;
  }, {});

  return (
    <div className="flex flex-col h-full gap-4 overflow-y-auto">
      {/* Server Info Cards */}
      {info && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: 'Valkey Version', value: info.version },
            { label: 'Memory Used', value: info.used_memory_human },
            { label: 'Connected Clients', value: info.connected_clients },
            { label: 'Commands Processed', value: Number(info.total_commands_processed).toLocaleString() },
          ].map(({ label, value }) => (
            <div key={label} className="bg-slate-800 rounded-xl p-3 border border-slate-700">
              <div className="text-slate-400 text-xs mb-1">{label}</div>
              <div className="text-white font-bold text-lg">{value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Hit rate bar */}
      {info && (
        <div className="bg-slate-800 rounded-xl p-3 border border-slate-700">
          <div className="flex justify-between text-xs text-slate-400 mb-1">
            <span>Cache Hit Rate</span>
            <span>
              {info.keyspace_hits} hits / {parseInt(info.keyspace_hits) + parseInt(info.keyspace_misses)} total
            </span>
          </div>
          <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{
                width: `${
                  parseInt(info.keyspace_hits) + parseInt(info.keyspace_misses) > 0
                    ? Math.round(
                        (parseInt(info.keyspace_hits) /
                          (parseInt(info.keyspace_hits) + parseInt(info.keyspace_misses))) *
                          100
                      )
                    : 0
                }%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Controls */}
      <div className="flex gap-2 items-center">
        <input
          type="text"
          placeholder="Filter keys..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="flex-1 bg-slate-800 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
        />
        <button
          onClick={fetchAll}
          disabled={loading}
          className="px-3 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-sm transition-colors"
        >
          {loading ? '⟳' : '↻ Refresh'}
        </button>
        <button
          onClick={() => setAutoRefresh((v) => !v)}
          className={`px-3 py-2 rounded-lg text-sm transition-colors ${
            autoRefresh ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
          }`}
        >
          {autoRefresh ? '⏸ Live' : '▶ Live'}
        </button>
      </div>

      {/* Key count */}
      <div className="text-slate-500 text-xs">
        {filtered.length} keys{filter && ` matching "${filter}"`} across {Object.keys(grouped).length} namespaces
        {autoRefresh && <span className="ml-2 text-violet-400 animate-pulse">● refreshing every 3s</span>}
      </div>

      {/* Keys grouped by namespace */}
      {Object.entries(grouped).map(([prefix, groupKeys]) => (
        <div key={prefix} className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-2 bg-slate-750 border-b border-slate-700 flex items-center justify-between">
            <span className="text-slate-300 font-medium text-sm">
              <span className="text-violet-400 font-mono">{prefix}:</span>*
            </span>
            <span className="text-slate-500 text-xs">{groupKeys.length} keys</span>
          </div>
          <div className="divide-y divide-slate-700/50">
            {groupKeys.map((k) => (
              <div
                key={k.key}
                className="px-4 py-3 flex items-start gap-3 hover:bg-slate-750 group"
              >
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-white text-xs truncate max-w-xs">{k.key}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-bold ${TYPE_COLORS[k.type] || TYPE_COLORS.none}`}>
                      {k.type}
                    </span>
                    <span className={`text-xs font-mono ${TTL_COLOR(k.ttl)}`}>
                      TTL: {formatTTL(k.ttl)}
                    </span>
                  </div>
                  {k.preview && (
                    <div className="text-slate-500 text-xs font-mono truncate max-w-full">
                      {k.preview.length >= 120 ? k.preview.slice(0, 120) + '…' : k.preview}
                    </div>
                  )}
                </div>
                <button
                  onClick={() => deleteKey(k.key)}
                  className="opacity-0 group-hover:opacity-100 transition-opacity text-red-400 hover:text-red-300 text-xs px-2 py-1 rounded bg-red-950 shrink-0"
                >
                  DEL
                </button>
              </div>
            ))}
          </div>
        </div>
      ))}

      {filtered.length === 0 && !loading && (
        <div className="text-center text-slate-600 py-8">No keys found</div>
      )}
    </div>
  );
}
