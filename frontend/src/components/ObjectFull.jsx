import { useState } from 'react';

const ENCODING_COLORS = {
  int: 'text-blue-300', embstr: 'text-green-300', raw: 'text-yellow-300',
  listpack: 'text-purple-300', ziplist: 'text-purple-300', quicklist: 'text-orange-300',
  skiplist: 'text-red-300', hashtable: 'text-pink-300', intset: 'text-cyan-300',
  stream: 'text-teal-300', unknown: 'text-slate-400',
};

export default function ObjectFull() {
  const [objects, setObjects] = useState([]);
  const [help, setHelp] = useState(null);
  const [singleKey, setSingleKey] = useState('obj:int');
  const [singleResult, setSingleResult] = useState(null);
  const [loading, setLoading] = useState('');

  const seed = async () => {
    setLoading('seed');
    const r = await fetch('/api/object-full/seed', { method: 'POST' });
    const d = await r.json();
    if (d.details) setObjects(d.details);
    setLoading('');
  };

  const fetchAll = async () => {
    setLoading('all');
    const r = await fetch('/api/object-full/all');
    const d = await r.json();
    if (d.objects) setObjects(d.objects);
    setLoading('');
  };

  const getHelp = async () => {
    setLoading('help');
    const r = await fetch('/api/object-full/help');
    setHelp(await r.json());
    setLoading('');
  };

  const inspectKey = async () => {
    if (!singleKey) return;
    setLoading('single');
    const [encR, refR, idleR] = await Promise.all([
      fetch(`/api/object-full/encoding?key=${encodeURIComponent(singleKey)}`),
      fetch(`/api/object-full/refcount?key=${encodeURIComponent(singleKey)}`),
      fetch(`/api/object-full/idletime?key=${encodeURIComponent(singleKey)}`),
    ]);
    const [enc, ref, idle] = await Promise.all([encR.json(), refR.json(), idleR.json()]);
    setSingleResult({ encoding: enc.encoding, refcount: ref.refcount, idletime: idle.idletime, type: enc.type });
    setLoading('');
  };

  const ENCODING_NOTES = {
    int: 'Integer stored as plain number',
    embstr: 'Short string ≤44 bytes, inline allocation',
    raw: 'Long string >44 bytes, separate allocation',
    listpack: 'Compact encoding for small lists/hashes/zsets/sets',
    ziplist: 'Legacy compact encoding (pre-7.0)',
    quicklist: 'Linked list of listpacks/ziplists',
    skiplist: 'Sorted set with many members',
    hashtable: 'Hash table for large hashes/sets',
    intset: 'Set of integers stored as array',
    stream: 'Radix tree + listpack for streams',
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-amber-400">🔬 OBJECT Commands</h2>
        <span className="text-xs text-slate-400">OBJECT ENCODING · REFCOUNT · IDLETIME · FREQ · HELP</span>
      </div>

      {/* Actions */}
      <div className="flex gap-3 flex-wrap">
        <button onClick={seed} disabled={loading==='seed'} className="px-4 py-2 bg-amber-600 hover:bg-amber-500 rounded-lg font-semibold text-sm">
          {loading==='seed' ? 'Seeding…' : '🌱 Seed Demo Keys'}
        </button>
        <button onClick={fetchAll} disabled={loading==='all'} className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg font-semibold text-sm">
          {loading==='all' ? '…' : '🔄 Refresh All'}
        </button>
        <button onClick={getHelp} disabled={loading==='help'} className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg font-semibold text-sm">
          OBJECT HELP
        </button>
      </div>

      {/* Inspect single key */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-amber-300">Inspect Any Key</h3>
        <div className="flex gap-2">
          <input value={singleKey} onChange={e=>setSingleKey(e.target.value)} className="flex-1 bg-slate-700 rounded px-3 py-1 text-sm font-mono" placeholder="key name"/>
          <button onClick={inspectKey} disabled={loading==='single'} className="px-4 py-1 bg-amber-600 hover:bg-amber-500 rounded text-sm font-semibold">Inspect</button>
        </div>
        {singleResult && (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Type', value: singleResult.type, color: 'text-slate-200' },
              { label: 'Encoding', value: singleResult.encoding, color: ENCODING_COLORS[singleResult.encoding] || 'text-slate-200' },
              { label: 'Refcount', value: singleResult.refcount, color: 'text-blue-300' },
              { label: 'Idletime', value: `${singleResult.idletime}s`, color: 'text-green-300' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-700 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">{label}</p>
                <p className={`font-bold ${color}`}>{String(value ?? '—')}</p>
              </div>
            ))}
          </div>
        )}
        {singleResult?.encoding && ENCODING_NOTES[singleResult.encoding] && (
          <p className="text-xs text-slate-400 italic">{ENCODING_NOTES[singleResult.encoding]}</p>
        )}
      </div>

      {/* All objects table */}
      {objects.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <h3 className="font-semibold text-amber-300 mb-3">All obj:* Keys</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-700">
                  <th className="pb-2 pr-4">Key</th>
                  <th className="pb-2 pr-4">Type</th>
                  <th className="pb-2 pr-4">Encoding</th>
                  <th className="pb-2 pr-4">Refcount</th>
                  <th className="pb-2">Idletime</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {objects.map(o => (
                  <tr key={o.key} className="hover:bg-slate-700/50 cursor-pointer" onClick={() => setSingleKey(o.key)}>
                    <td className="py-2 pr-4 font-mono text-xs text-amber-300">{o.key}</td>
                    <td className="py-2 pr-4 text-slate-300">{o.type}</td>
                    <td className={`py-2 pr-4 font-semibold ${ENCODING_COLORS[o.encoding] || 'text-slate-400'}`}>{o.encoding}</td>
                    <td className="py-2 pr-4 text-blue-300">{o.refcount}</td>
                    <td className="py-2 text-green-300">{o.idletime}s</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Encoding legend */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <h3 className="font-semibold text-slate-300 mb-3">Internal Encodings Guide</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
          {Object.entries(ENCODING_NOTES).map(([enc, note]) => (
            <div key={enc} className="bg-slate-700/50 rounded p-2">
              <span className={`font-mono font-semibold text-xs ${ENCODING_COLORS[enc]}`}>{enc}</span>
              <p className="text-xs text-slate-400 mt-1">{note}</p>
            </div>
          ))}
        </div>
      </div>

      {help?.help && (
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <h3 className="font-semibold text-slate-300 mb-2">OBJECT HELP</h3>
          <div className="font-mono text-xs text-slate-300 space-y-1">
            {help.help.map((line, i) => <p key={i}>{String(line)}</p>)}
          </div>
        </div>
      )}
    </div>
  );
}
