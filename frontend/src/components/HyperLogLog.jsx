import { useState, useEffect } from 'react';

const DEMO_PAGES = ['home', 'dashboard', 'pricing', 'blog', 'docs', 'signup', 'login'];
const DEMO_EVENTS = ['page_view', 'button_click', 'purchase', 'signup', 'login', 'search'];

export default function HyperLogLog() {
  const [hlls, setHlls] = useState([]);
  const [key, setKey] = useState('visitors:today');
  const [value, setValue] = useState('');
  const [lastResult, setLastResult] = useState(null);
  const [mergeResult, setMergeResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    const r = await fetch('/api/hll/all').catch(() => null);
    if (r?.ok) setHlls(await r.json());
  };

  useEffect(() => { loadAll(); }, []);

  const track = async (k = key, v = value) => {
    if (!k || !v) return;
    setLoading(true);
    const r = await fetch('/api/hll/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: k, value: v }),
    }).catch(() => null);
    if (r?.ok) { setLastResult(await r.json()); setValue(''); await loadAll(); }
    setLoading(false);
  };

  const bulkSimulate = async () => {
    setLoading(true);
    // Simulate 200 unique visitors across pages
    const promises = [];
    for (let i = 0; i < 200; i++) {
      const page = DEMO_PAGES[i % DEMO_PAGES.length];
      const uid = `user_${Math.floor(Math.random() * 500)}`;
      promises.push(fetch('/api/hll/track', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: `visitors:${page}`, value: uid }),
      }));
    }
    await Promise.all(promises);
    await loadAll();
    setLoading(false);
  };

  const mergeAll = async () => {
    setLoading(true);
    const pageKeys = hlls.filter((h) => h.key.startsWith('hll:visitors:')).map((h) => h.key.replace('hll:', ''));
    if (pageKeys.length < 2) { setLoading(false); return; }
    const r = await fetch('/api/hll/merge', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ destKey: 'all_visitors', sourceKeys: pageKeys }),
    }).catch(() => null);
    if (r?.ok) { setMergeResult(await r.json()); await loadAll(); }
    setLoading(false);
  };

  const accuracy = 0.81; // HyperLogLog ~0.81% std error

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">HyperLogLog — Unique Visitor Counter</h2>
        <p className="text-slate-400 text-sm">Probabilistic unique counting — <code className="text-emerald-400">PFADD</code> / <code className="text-emerald-400">PFCOUNT</code> / <code className="text-emerald-400">PFMERGE</code></p>
      </div>

      {/* Accuracy callout */}
      <div className="bg-violet-900/30 border border-violet-700 rounded-xl p-4 flex gap-4 items-center">
        <div className="text-4xl">🎲</div>
        <div>
          <div className="text-violet-300 font-bold">~0.81% standard error</div>
          <div className="text-slate-400 text-sm">Uses only <span className="text-white font-semibold">12 KB</span> of memory regardless of cardinality — vs <span className="text-red-400">~4 MB</span> for a Set with 500K elements</div>
        </div>
      </div>

      {/* Track form */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="text-slate-300 font-semibold">Track a Unique Value</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="HLL key (e.g. visitors:today)" className="flex-1 min-w-40 bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none" />
          <input value={value} onChange={(e) => setValue(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && track()} placeholder="Value (e.g. user_123)" className="flex-1 min-w-40 bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none" />
          <button onClick={() => track()} disabled={loading || !key || !value} className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium">PFADD</button>
        </div>
        <div className="flex gap-2 flex-wrap">
          <span className="text-slate-500 text-xs pt-2">Quick add:</span>
          {DEMO_PAGES.slice(0, 5).map((p) => (
            <button key={p} onClick={() => track(`visitors:${p}`, `user_${Math.floor(Math.random() * 300)}`)}
              disabled={loading} className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded">
              visitors:{p}
            </button>
          ))}
          <button onClick={bulkSimulate} disabled={loading} className="text-xs px-3 py-1 bg-violet-800 hover:bg-violet-700 text-violet-200 rounded font-medium">
            Simulate 200 visits
          </button>
        </div>
      </div>

      {/* Result */}
      {lastResult && (
        <div className="bg-slate-800 rounded-xl p-4 flex gap-4 items-center">
          <div>
            <div className="text-slate-400 text-xs uppercase font-semibold">Key</div>
            <div className="text-violet-300 font-mono text-sm">{lastResult.key}</div>
          </div>
          <div>
            <div className="text-slate-400 text-xs uppercase font-semibold">Estimated Count</div>
            <div className="text-white text-2xl font-bold">{lastResult.estimatedCount.toLocaleString()}</div>
          </div>
          <div>
            <div className="text-slate-400 text-xs uppercase font-semibold">Was New</div>
            <div className={`text-sm font-semibold ${lastResult.changed ? 'text-emerald-400' : 'text-slate-500'}`}>{lastResult.changed ? 'Yes (new unique)' : 'No (duplicate)'}</div>
          </div>
        </div>
      )}

      {/* HLL cards */}
      {hlls.length > 0 && (
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-slate-300 font-semibold">Active HyperLogLogs</h3>
            <button onClick={mergeAll} disabled={loading} className="text-xs bg-violet-700 hover:bg-violet-600 text-white px-3 py-1.5 rounded-lg">PFMERGE all → all_visitors</button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
            {hlls.map((h) => (
              <div key={h.key} className="bg-slate-800 rounded-xl p-3 border border-slate-700">
                <div className="text-violet-300 font-mono text-xs truncate">{h.key.replace('hll:', '')}</div>
                <div className="text-white text-2xl font-bold mt-1">{h.estimatedCount.toLocaleString()}</div>
                <div className="text-slate-500 text-xs">~±{Math.ceil(h.estimatedCount * 0.0081)} margin</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {mergeResult && (
        <div className="bg-violet-900/30 border border-violet-700 rounded-xl p-4">
          <div className="text-violet-300 font-semibold">PFMERGE Result</div>
          <div className="text-white text-3xl font-bold">{mergeResult.estimatedCount.toLocaleString()}</div>
          <div className="text-slate-400 text-sm">total unique across {mergeResult.mergedFrom.length} HLL keys</div>
        </div>
      )}
    </div>
  );
}
