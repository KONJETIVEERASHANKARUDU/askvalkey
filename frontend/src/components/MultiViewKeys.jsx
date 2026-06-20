import { useState } from 'react';

const TYPE_COLORS = {
  string: 'text-green-300', hash: 'text-yellow-300', list: 'text-blue-300',
  set: 'text-purple-300', zset: 'text-orange-300', stream: 'text-teal-300',
  none: 'text-slate-500',
};

const ENCODING_COLORS = {
  int: 'bg-blue-900/40 text-blue-300', embstr: 'bg-green-900/40 text-green-300',
  raw: 'bg-yellow-900/40 text-yellow-300', listpack: 'bg-purple-900/40 text-purple-300',
  ziplist: 'bg-purple-900/40 text-purple-300', quicklist: 'bg-orange-900/40 text-orange-300',
  skiplist: 'bg-red-900/40 text-red-300', hashtable: 'bg-pink-900/40 text-pink-300',
  intset: 'bg-cyan-900/40 text-cyan-300', stream: 'bg-teal-900/40 text-teal-300',
};

export default function MultiViewKeys() {
  const [seeded, setSeeded] = useState(false);
  const [keys, setKeys] = useState([]);
  const [scanCursor, setScanCursor] = useState('0');
  const [scanResults, setScanResults] = useState([]);
  const [singleKey, setSingleKey] = useState('mv:hash');
  const [singleResult, setSingleResult] = useState(null);
  const [memResult, setMemResult] = useState(null);
  const [match, setMatch] = useState('mv:*');
  const [loading, setLoading] = useState('');

  const seed = async () => {
    setLoading('seed');
    const r = await fetch('/api/multiview/seed', { method: 'POST' });
    const d = await r.json();
    setSeeded(d.ok);
    setLoading('');
    await fetchAll();
  };

  const fetchAll = async () => {
    setLoading('all');
    const r = await fetch(`/api/multiview/scan-all?match=${encodeURIComponent(match)}`);
    const d = await r.json();
    if (d.keys) setKeys(d.keys);
    setLoading('');
  };

  const scanStep = async () => {
    setLoading('scan');
    const r = await fetch('/api/multiview/scan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cursor: scanCursor, match }),
    });
    const d = await r.json();
    setScanCursor(d.cursor);
    setScanResults(prev => (scanCursor === '0' ? d.keys : [...prev, ...d.keys]));
    setLoading('');
  };

  const inspectKey = async () => {
    if (!singleKey) return;
    setLoading('single');
    const [metaR, memR] = await Promise.all([
      fetch(`/api/multiview/object-meta?key=${encodeURIComponent(singleKey)}`),
      fetch(`/api/multiview/memory-usage?key=${encodeURIComponent(singleKey)}`),
    ]);
    setSingleResult(await metaR.json());
    setMemResult(await memR.json());
    setLoading('');
  };

  const SCAN_DONE = scanCursor === '0' && scanResults.length > 0;

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-lime-400">🗂 Multi-View Keys</h2>
        <span className="text-xs text-slate-400">SCAN · TYPE · OBJECT ENCODING · MEMORY USAGE · cursor iteration</span>
      </div>

      {/* Seed + pattern */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <div className="flex gap-3 items-center flex-wrap">
          <button onClick={seed} disabled={loading==='seed'} className="px-4 py-2 bg-lime-600 hover:bg-lime-500 rounded-lg font-semibold text-sm">
            {loading==='seed' ? 'Seeding…' : '🌱 Seed Demo Keys'}
          </button>
          <div className="flex gap-2 items-center">
            <input value={match} onChange={e=>setMatch(e.target.value)} placeholder="MATCH pattern" className="bg-slate-700 rounded px-3 py-1 text-sm font-mono w-32"/>
            <button onClick={fetchAll} disabled={loading==='all'} className="px-3 py-1 bg-slate-600 hover:bg-slate-500 rounded text-sm font-semibold">
              Fetch All
            </button>
          </div>
          {seeded && <span className="text-lime-400 text-sm">✓ mv:* keys ready</span>}
        </div>
      </div>

      {/* Full key table */}
      {keys.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <h3 className="font-semibold text-lime-300 mb-3">All Keys ({keys.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-700">
                  <th className="pb-2 pr-4">Key</th>
                  <th className="pb-2 pr-4">Type</th>
                  <th className="pb-2 pr-4">Encoding</th>
                  <th className="pb-2">TTL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {keys.map(k => (
                  <tr key={k.key} className="hover:bg-slate-700/40 cursor-pointer" onClick={() => setSingleKey(k.key)}>
                    <td className="py-2 pr-4 font-mono text-xs text-lime-300">{k.key}</td>
                    <td className={`py-2 pr-4 ${TYPE_COLORS[k.type] || 'text-slate-300'}`}>{k.type}</td>
                    <td className="py-2 pr-4">
                      <span className={`px-2 py-0.5 rounded text-xs font-mono ${ENCODING_COLORS[k.encoding] || 'bg-slate-700 text-slate-400'}`}>
                        {k.encoding}
                      </span>
                    </td>
                    <td className="py-2 text-xs text-slate-400">{k.ttl === -1 ? '∞' : k.ttl === -2 ? 'gone' : `${k.ttl}s`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Inspect single key */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-yellow-300">Inspect Key</h3>
        <div className="flex gap-2">
          <input value={singleKey} onChange={e=>setSingleKey(e.target.value)} className="flex-1 bg-slate-700 rounded px-3 py-1 text-sm font-mono"/>
          <button onClick={inspectKey} disabled={loading==='single'} className="px-4 py-1 bg-yellow-600 hover:bg-yellow-500 rounded text-sm font-semibold">
            {loading==='single' ? '…' : 'Inspect'}
          </button>
        </div>
        {singleResult && (
          <div className="grid grid-cols-5 gap-3">
            {[
              { label: 'Encoding', value: singleResult.encoding, extra: ENCODING_COLORS[singleResult.encoding] },
              { label: 'Refcount', value: singleResult.refcount },
              { label: 'Idletime', value: `${singleResult.idletime}s` },
              { label: 'Memory', value: memResult?.bytes ? `${memResult.bytes}B` : '—' },
              { label: 'Approx', value: memResult?.bytes ? `~${(memResult.bytes/1024).toFixed(2)}KB` : '—' },
            ].map(({ label, value, extra }) => (
              <div key={label} className="bg-slate-700 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">{label}</p>
                <p className={`font-bold text-sm mt-1 ${extra ? extra.split(' ')[1] || 'text-white' : 'text-white'}`}>{String(value ?? '—')}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SCAN cursor demo */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-cyan-300">SCAN Cursor Iteration</h3>
        <p className="text-xs text-slate-400">SCAN 0 MATCH mv:* COUNT 20 → follow cursor until 0</p>
        <div className="flex gap-3 items-center">
          <button onClick={scanStep} disabled={loading==='scan' || SCAN_DONE} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-semibold text-sm">
            {loading==='scan' ? 'Scanning…' : SCAN_DONE ? '✓ Complete' : `SCAN cursor=${scanCursor}`}
          </button>
          <button onClick={() => { setScanCursor('0'); setScanResults([]); }} className="px-3 py-2 bg-slate-600 hover:bg-slate-500 rounded text-sm">
            Reset
          </button>
          <span className="text-xs text-slate-400">{scanResults.length} found, cursor: <span className="font-mono text-cyan-400">{scanCursor}</span></span>
        </div>
        {scanResults.length > 0 && (
          <div className="flex flex-wrap gap-2 max-h-24 overflow-y-auto">
            {scanResults.map(k => (
              <span key={k.key} className="px-2 py-0.5 bg-slate-700 rounded font-mono text-xs text-cyan-300">{k.key}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
