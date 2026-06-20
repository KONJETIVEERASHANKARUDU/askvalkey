import { useState, useRef } from 'react';

const WINDOW_COLORS = ['bg-blue-500', 'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500'];

export default function RateLimiterDemo() {
  const [key, setKey] = useState('demo_user');
  const [limit, setLimit] = useState(10);
  const [window, setWindow] = useState(60);
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [autoFire, setAutoFire] = useState(false);
  const autoRef = useRef(null);

  const fire = async (k = key) => {
    setLoading(true);
    try {
      const r = await fetch(`/api/ratelimit/check?key=${encodeURIComponent(k)}&limit=${limit}&window=${window}`);
      const d = await r.json();
      setResult(d);
      setHistory((prev) => [{ ...d, time: new Date().toLocaleTimeString() }, ...prev.slice(0, 19)]);
    } catch {}
    setLoading(false);
  };

  const reset = async () => {
    await fetch(`/api/ratelimit/reset/${encodeURIComponent(key)}`, { method: 'DELETE' });
    setResult(null);
    setHistory([]);
  };

  const toggleAuto = () => {
    if (autoFire) {
      clearInterval(autoRef.current);
      setAutoFire(false);
    } else {
      setAutoFire(true);
      autoRef.current = setInterval(() => fire(), 500);
    }
  };

  // Visualise tokens in window
  const slots = result ? Array.from({ length: limit }, (_, i) => i < result.count) : [];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Rate Limiter Demo</h2>
        <p className="text-slate-400 text-sm">Sliding window pattern — <code className="text-emerald-400">ZADD</code> + <code className="text-emerald-400">ZREMRANGEBYSCORE</code> + <code className="text-emerald-400">ZCOUNT</code></p>
      </div>

      {/* Config */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-slate-800 rounded-xl p-4">
        <div>
          <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Client Key</label>
          <input
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="w-full bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none"
            placeholder="user_id or ip_address"
          />
        </div>
        <div>
          <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Max Requests: {limit}</label>
          <input
            type="range" min="1" max="30" value={limit}
            onChange={(e) => setLimit(parseInt(e.target.value))}
            className="w-full accent-blue-500"
          />
        </div>
        <div>
          <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Window: {window}s</label>
          <input
            type="range" min="5" max="120" step="5" value={window}
            onChange={(e) => setWindow(parseInt(e.target.value))}
            className="w-full accent-violet-500"
          />
        </div>
      </div>

      {/* Controls */}
      <div className="flex gap-3 flex-wrap">
        <button
          onClick={() => fire()}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-medium"
        >
          Send Request
        </button>
        <button
          onClick={toggleAuto}
          className={`px-5 py-2 rounded-lg font-medium transition-all ${autoFire ? 'bg-red-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
        >
          {autoFire ? '⏹ Stop Burst' : '▶ Burst Fire (2/s)'}
        </button>
        <button onClick={reset} className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-5 py-2 rounded-lg font-medium">
          Reset Window
        </button>
      </div>

      {/* Result */}
      {result && (
        <div className={`rounded-xl p-5 border-2 ${result.allowed ? 'bg-emerald-900/30 border-emerald-600' : 'bg-red-900/30 border-red-600'}`}>
          <div className="flex items-center gap-3 mb-4">
            <span className="text-3xl">{result.allowed ? '✅' : '🚫'}</span>
            <div>
              <div className={`text-xl font-bold ${result.allowed ? 'text-emerald-400' : 'text-red-400'}`}>
                {result.allowed ? 'Request Allowed' : 'Rate Limited'}
              </div>
              <div className="text-slate-400 text-sm">
                {result.count}/{result.limit} requests in last {result.window}s
                {!result.allowed && ` · resets in ~${result.resetIn}s`}
              </div>
            </div>
            <div className="ml-auto text-right">
              <div className="text-slate-300 text-sm font-medium">{result.remaining} remaining</div>
              <div className="text-slate-500 text-xs">key: {result.key}</div>
            </div>
          </div>

          {/* Token slots visualisation */}
          <div className="flex flex-wrap gap-1.5">
            {slots.map((used, i) => (
              <div
                key={i}
                className={`w-8 h-8 rounded-md transition-all ${used ? 'bg-red-500' : 'bg-emerald-700 opacity-40'}`}
                title={used ? 'Used' : 'Available'}
              />
            ))}
          </div>
          <div className="flex gap-4 mt-2 text-xs text-slate-500">
            <span>🔴 Used ({result.count})</span>
            <span>🟢 Available ({result.remaining})</span>
          </div>
        </div>
      )}

      {/* Sliding window timeline */}
      {result?.timestamps && result.timestamps.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-4">
          <h3 className="text-slate-300 text-sm font-semibold mb-3">Request Timeline (last {result.window}s window)</h3>
          <div className="relative h-10 bg-slate-900 rounded-lg overflow-hidden">
            {(() => {
              const now = Date.now();
              const wStart = now - result.window * 1000;
              return result.timestamps.map((ts, i) => {
                const pct = Math.max(0, Math.min(100, ((ts - wStart) / (result.window * 1000)) * 100));
                return (
                  <div
                    key={i}
                    className={`absolute top-1 bottom-1 w-2 rounded ${WINDOW_COLORS[i % WINDOW_COLORS.length]}`}
                    style={{ left: `${pct}%` }}
                    title={new Date(ts).toLocaleTimeString()}
                  />
                );
              });
            })()}
          </div>
          <div className="flex justify-between text-xs text-slate-600 mt-1">
            <span>-{result.window}s</span><span>now</span>
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="text-slate-300 text-sm font-semibold">Request History</h3>
          </div>
          <div className="divide-y divide-slate-700 max-h-48 overflow-y-auto">
            {history.map((h, i) => (
              <div key={i} className="flex items-center justify-between px-4 py-2 text-sm">
                <span className="text-slate-500 text-xs w-16">{h.time}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${h.allowed ? 'bg-emerald-900 text-emerald-300' : 'bg-red-900 text-red-300'}`}>
                  {h.allowed ? 'PASS' : 'BLOCK'}
                </span>
                <span className="text-slate-400">{h.count}/{h.limit}</span>
                <span className="text-slate-500 text-xs">{h.remaining} left</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Valkey command breakdown */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-3">Valkey Commands per Request</h3>
        <div className="space-y-2 font-mono text-sm">
          <div><span className="text-amber-400">ZREMRANGEBYSCORE</span> <span className="text-slate-400">ratelimit:demo:{key} 0 {Date.now() - window * 1000}</span></div>
          <div><span className="text-blue-400">ZADD</span> <span className="text-slate-400">ratelimit:demo:{key} {Date.now()} "req_id"</span></div>
          <div><span className="text-emerald-400">ZCOUNT</span> <span className="text-slate-400">ratelimit:demo:{key} {Date.now() - window * 1000} +inf</span></div>
          <div><span className="text-violet-400">EXPIRE</span> <span className="text-slate-400">ratelimit:demo:{key} {window}</span></div>
          <div className="text-slate-500 text-xs mt-2">All 4 commands run atomically in a pipeline</div>
        </div>
      </div>
    </div>
  );
}
