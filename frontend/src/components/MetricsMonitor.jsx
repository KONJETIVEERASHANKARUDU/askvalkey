import { useState, useEffect } from 'react';

const METRIC_LABELS = {
  used_memory: { label: 'Memory Used', unit: 'bytes', format: (v) => `${(v / 1024).toFixed(1)} KB`, color: '#8b5cf6' },
  connected_clients: { label: 'Connected Clients', unit: 'clients', format: (v) => v.toString(), color: '#3b82f6' },
  ops_per_sec: { label: 'Ops / Second', unit: 'ops/s', format: (v) => v.toFixed(1), color: '#10b981' },
  keyspace_hits: { label: 'Keyspace Hits', unit: 'hits', format: (v) => v.toLocaleString(), color: '#f59e0b' },
  keyspace_misses: { label: 'Keyspace Misses', unit: 'misses', format: (v) => v.toLocaleString(), color: '#ef4444' },
};

function Sparkline({ data, color, height = 50 }) {
  if (!data || data.length < 2) return <div className="text-slate-600 text-xs">No data</div>;
  const vals = data.map((d) => d.val);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const range = max - min || 1;
  const w = 200;
  const points = vals.map((v, i) => {
    const x = (i / (vals.length - 1)) * w;
    const y = height - ((v - min) / range) * (height - 4);
    return `${x},${y}`;
  });
  return (
    <svg width={w} height={height} className="w-full">
      <polyline fill="none" stroke={color} strokeWidth="2" points={points.join(' ')} />
      <polyline
        fill={`${color}30`}
        stroke="none"
        points={`0,${height} ${points.join(' ')} ${w},${height}`}
      />
    </svg>
  );
}

export default function MetricsMonitor() {
  const [series, setSeries] = useState({});
  const [current, setCurrent] = useState({});
  const [alerts, setAlerts] = useState([]);
  const [auto, setAuto] = useState(true);
  const [lastUpdate, setLastUpdate] = useState(null);

  const fetchAll = async () => {
    try {
      const r = await fetch('/api/metrics/all-series');
      const d = await r.json();
      setSeries(d.series || {});
      setAlerts(d.alerts || []);

      // Extract latest values
      const cur = {};
      for (const [k, pts] of Object.entries(d.series || {})) {
        if (pts && pts.length > 0) cur[k] = pts[pts.length - 1].val;
      }
      setCurrent(cur);
      setLastUpdate(new Date().toLocaleTimeString());
    } catch {}
  };

  useEffect(() => {
    fetchAll();
    if (!auto) return;
    const id = setInterval(fetchAll, 3000);
    return () => clearInterval(id);
  }, [auto]);

  const hitRate = (() => {
    const h = current.keyspace_hits || 0;
    const m = current.keyspace_misses || 0;
    return h + m > 0 ? ((h / (h + m)) * 100).toFixed(1) : '100.0';
  })();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-bold text-lg">Metrics Monitor</h2>
          <p className="text-slate-400 text-sm">Real-time Valkey time-series via <code className="text-emerald-400">ZADD</code> / <code className="text-emerald-400">ZRANGE</code></p>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdate && <span className="text-slate-500 text-xs">Updated {lastUpdate}</span>}
          <button
            onClick={() => setAuto((a) => !a)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${auto ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'}`}
          >
            {auto ? '● Live' : '○ Paused'}
          </button>
          <button onClick={fetchAll} className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1.5 rounded-lg text-sm">
            Refresh
          </button>
        </div>
      </div>

      {/* Alerts */}
      {alerts.map((a, i) => (
        <div key={i} className="flex items-center gap-2 bg-amber-900/40 border border-amber-700 px-4 py-2 rounded-lg text-amber-300 text-sm">
          <span>⚠</span> {a.msg}
        </div>
      ))}

      {/* Hit rate banner */}
      <div className="bg-slate-800 rounded-xl p-4 flex items-center gap-4">
        <div className="text-3xl font-bold text-emerald-400">{hitRate}%</div>
        <div>
          <div className="text-white font-medium">Cache Hit Rate</div>
          <div className="text-slate-400 text-sm">{(current.keyspace_hits || 0).toLocaleString()} hits / {(current.keyspace_misses || 0).toLocaleString()} misses</div>
        </div>
        <div className="flex-1">
          <div className="h-3 bg-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${hitRate}%` }}
            />
          </div>
        </div>
      </div>

      {/* Metric cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Object.entries(METRIC_LABELS).map(([key, cfg]) => {
          const pts = series[key] || [];
          const val = current[key] ?? 0;
          const prev = pts.length > 1 ? pts[pts.length - 2]?.val : null;
          const delta = prev !== null ? val - prev : null;
          return (
            <div key={key} className="bg-slate-800 rounded-xl p-4 space-y-2">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-slate-400 text-xs uppercase font-semibold">{cfg.label}</div>
                  <div className="text-white text-xl font-bold mt-1">{cfg.format(val)}</div>
                </div>
                {delta !== null && (
                  <span className={`text-xs px-2 py-1 rounded-full ${delta >= 0 ? 'bg-emerald-900/50 text-emerald-400' : 'bg-red-900/50 text-red-400'}`}>
                    {delta >= 0 ? '+' : ''}{delta.toFixed(delta < 1 && delta > -1 ? 2 : 0)}
                  </span>
                )}
              </div>
              <Sparkline data={pts} color={cfg.color} />
              <div className="text-slate-600 text-xs">{pts.length} data points</div>
            </div>
          );
        })}
      </div>

      {/* Valkey key info */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-3">Time-Series Storage in Valkey</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Object.keys(METRIC_LABELS).map((k) => (
            <div key={k} className="bg-slate-900 rounded-lg p-3 text-xs">
              <div className="text-emerald-400 font-mono mb-1">metrics:ts:{k}</div>
              <div className="text-slate-500">ZSET — score=timestamp</div>
              <div className="text-slate-400 mt-1">{series[k]?.length || 0} entries</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
