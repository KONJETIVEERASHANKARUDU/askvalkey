import { useState, useEffect } from 'react';

const ENCODING_INFO = {
  int:        { desc: 'Integer encoded (0–9999)', color: 'bg-blue-900/40 text-blue-300 border-blue-700/40' },
  embstr:     { desc: 'Short string ≤44 bytes', color: 'bg-violet-900/40 text-violet-300 border-violet-700/40' },
  raw:        { desc: 'Long string >44 bytes', color: 'bg-red-900/40 text-red-300 border-red-700/40' },
  listpack:   { desc: 'Compact array (small)', color: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/40' },
  hashtable:  { desc: 'Hash table (large)', color: 'bg-orange-900/40 text-orange-300 border-orange-700/40' },
  skiplist:   { desc: 'Skip list (large zset)', color: 'bg-pink-900/40 text-pink-300 border-pink-700/40' },
  quicklist:  { desc: 'Linked list of listpacks', color: 'bg-cyan-900/40 text-cyan-300 border-cyan-700/40' },
  intset:     { desc: 'Integer set (small)', color: 'bg-yellow-900/40 text-yellow-300 border-yellow-700/40' },
  ziplist:    { desc: 'Zip list (legacy)', color: 'bg-slate-700/40 text-slate-300 border-slate-600/40' },
};

export default function ObjectEncodings() {
  const [keys, setKeys] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [selected, setSelected] = useState(null);
  const [keyDetail, setKeyDetail] = useState(null);
  const [loading, setLoading] = useState('');

  async function init() {
    setLoading('init');
    await fetch('/api/object-encoding/demo', { method: 'POST' });
    setLoading('');
    loadAll();
  }

  async function loadAll() {
    const res = await fetch('/api/object-encoding/all-demo').then(r => r.json());
    setKeys(res.keys || []);
    if (res.keys?.length) setInitialized(true);
  }

  async function inspect(key) {
    setSelected(key);
    const res = await fetch(`/api/object-encoding/encoding/${encodeURIComponent(key)}`).then(r => r.json());
    setKeyDetail(res);
  }

  useEffect(() => { loadAll(); }, []);

  const grouped = keys.reduce((acc, k) => {
    const enc = k.encoding || 'unknown';
    if (!acc[enc]) acc[enc] = [];
    acc[enc].push(k);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔬 Object Encodings</h2>
        <p className="text-slate-400 text-xs">OBJECT ENCODING · OBJECT IDLETIME — How Valkey stores data internally</p>
      </div>

      {!initialized && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <p className="text-slate-400 text-sm mb-3">Create demo keys with different encodings</p>
          <button onClick={init} disabled={loading === 'init'}
            className="bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-medium text-sm">
            🔬 Create Demo Keys
          </button>
        </div>
      )}

      {initialized && (
        <button onClick={init} className="text-xs text-slate-500 hover:text-slate-300 self-end">↺ Re-init demo keys</button>
      )}

      {/* Encoding legend */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Encoding Types</div>
        <div className="grid grid-cols-2 gap-1.5">
          {Object.entries(ENCODING_INFO).map(([enc, { desc, color }]) => (
            <div key={enc} className={`flex gap-2 items-center p-1.5 rounded border ${color} text-xs`}>
              <span className="font-mono font-bold">{enc}</span>
              <span className="opacity-70">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Keys by encoding */}
      {Object.entries(grouped).map(([enc, ks]) => (
        <div key={enc} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className={`inline-flex items-center gap-2 px-2 py-1 rounded border text-xs font-mono font-bold mb-3 ${(ENCODING_INFO[enc] || {}).color || 'bg-slate-700 text-slate-300 border-slate-600'}`}>
            {enc} ({ks.length})
          </div>
          <div className="flex flex-col gap-1.5">
            {ks.map(k => (
              <div key={k.key} onClick={() => inspect(k.key)}
                className={`flex items-center gap-3 p-2 rounded cursor-pointer transition-colors ${selected === k.key ? 'bg-violet-900/30 border border-violet-700/50' : 'bg-slate-900 hover:bg-slate-700/50'}`}>
                <span className="text-slate-500 text-xs w-12">{k.type}</span>
                <span className="text-slate-200 font-mono text-xs flex-1">{k.key}</span>
                <span className="text-slate-500 text-xs">size: {k.size ?? '–'}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Key detail */}
      {keyDetail && (
        <div className="bg-slate-800 rounded-xl border border-violet-700/40 p-4">
          <div className="text-violet-400 text-xs font-semibold uppercase mb-2">Inspecting: {keyDetail.key}</div>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {[
              ['Type', keyDetail.type],
              ['Encoding', keyDetail.encoding],
              ['Idle (s)', keyDetail.idletime ?? 'n/a'],
              ['Size', keyDetail.size ?? 'n/a'],
            ].map(([l, v]) => (
              <div key={l} className="bg-slate-900 rounded p-2">
                <div className="text-slate-500 text-xs">{l}</div>
                <div className="text-emerald-300 font-mono font-bold">{v}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs font-mono text-slate-500">OBJECT ENCODING {keyDetail.key}</div>
        </div>
      )}
    </div>
  );
}
