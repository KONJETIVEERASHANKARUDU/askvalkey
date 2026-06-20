import { useState } from 'react';

const TYPE_COLORS = {
  string: 'bg-blue-900/40 text-blue-300 border-blue-700/40',
  hash: 'bg-violet-900/40 text-violet-300 border-violet-700/40',
  list: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/40',
  set: 'bg-orange-900/40 text-orange-300 border-orange-700/40',
  zset: 'bg-pink-900/40 text-pink-300 border-pink-700/40',
  stream: 'bg-cyan-900/40 text-cyan-300 border-cyan-700/40',
  none: 'bg-slate-700/40 text-slate-400 border-slate-600/40',
};

export default function KeyScanner() {
  const [pattern, setPattern] = useState('*');
  const [keys, setKeys] = useState([]);
  const [cursor, setCursor] = useState('0');
  const [nextCursor, setNextCursor] = useState('0');
  const [done, setDone] = useState(false);
  const [selected, setSelected] = useState(null);
  const [keyInfo, setKeyInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  async function scan(cur = '0') {
    setLoading(true);
    const res = await fetch(`/api/key-scanner/keys?pattern=${encodeURIComponent(pattern)}&cursor=${cur}&count=20`).then(r => r.json());
    setLoading(false);
    if (cur === '0') setKeys(res.keys || []);
    else setKeys(k => [...k, ...(res.keys || [])]);
    setNextCursor(res.cursor);
    setDone(res.done);
  }

  async function getKeyInfo(key) {
    setSelected(key);
    const res = await fetch(`/api/key-scanner/keyinfo/${encodeURIComponent(key)}`).then(r => r.json());
    setKeyInfo(res);
  }

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔎 Key Scanner</h2>
        <p className="text-slate-400 text-xs">SCAN · HSCAN · SSCAN · ZSCAN · OBJECT ENCODING — Safe cursor-based iteration</p>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Pattern</div>
        <div className="flex gap-2 mb-2">
          {['*', 'social:*', 'cart:*', 'bf:*', 'inv:*', 'tag:*', 'cb:*'].map(p => (
            <button key={p} onClick={() => setPattern(p)}
              className={`px-2 py-1 text-xs rounded font-mono transition-colors ${pattern === p ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
              {p}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input value={pattern} onChange={e => setPattern(e.target.value)}
            className="flex-1 bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:border-violet-500" />
          <button onClick={() => scan('0')} disabled={loading}
            className="bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium text-sm">
            {loading ? '…' : 'SCAN'}
          </button>
        </div>
        <div className="mt-2 text-xs text-slate-500 font-mono">
          SCAN {cursor} MATCH {pattern} COUNT 20
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 overflow-y-auto max-h-80">
          <div className="flex justify-between items-center mb-2">
            <div className="text-slate-400 text-xs font-semibold uppercase">Keys ({keys.length})</div>
            {!done && keys.length > 0 && (
              <button onClick={() => scan(nextCursor)}
                className="text-xs text-violet-400 hover:text-violet-300">load more ↓</button>
            )}
          </div>
          {keys.length === 0 && <p className="text-slate-500 text-xs">Run SCAN to list keys</p>}
          {keys.map(({ key, type, ttl }) => (
            <div key={key} onClick={() => getKeyInfo(key)}
              className={`flex items-center gap-2 py-1.5 px-2 rounded cursor-pointer mb-1 border ${selected === key ? 'bg-violet-900/30 border-violet-700/50' : 'bg-slate-900 border-transparent hover:border-slate-600'}`}>
              <span className={`text-xs px-1.5 py-0.5 rounded border ${TYPE_COLORS[type] || TYPE_COLORS.none}`}>{type}</span>
              <span className="text-slate-300 text-xs font-mono truncate flex-1">{key}</span>
              {ttl > 0 && <span className="text-orange-400 text-xs">{ttl}s</span>}
              {ttl === -1 && <span className="text-slate-600 text-xs">∞</span>}
            </div>
          ))}
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Key Info</div>
          {!keyInfo && <p className="text-slate-500 text-xs">Click a key to inspect</p>}
          {keyInfo && (
            <div className="flex flex-col gap-2">
              <div className="bg-slate-900 rounded p-2">
                <div className="text-slate-500 text-xs">Key</div>
                <div className="text-violet-300 font-mono text-xs break-all">{keyInfo.key}</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[
                  ['Type', keyInfo.type],
                  ['Encoding', keyInfo.encoding || 'n/a'],
                  ['TTL', keyInfo.ttl === -1 ? '∞ persistent' : keyInfo.ttl === -2 ? 'expired' : `${keyInfo.ttl}s`],
                  ['Size', keyInfo.size !== null ? keyInfo.size : 'n/a'],
                ].map(([label, val]) => (
                  <div key={label} className="bg-slate-900 rounded p-2">
                    <div className="text-slate-500 text-xs">{label}</div>
                    <div className="text-emerald-300 font-mono text-sm font-bold">{val}</div>
                  </div>
                ))}
              </div>
              <div className="text-xs text-slate-500 font-mono mt-1">
                OBJECT ENCODING {keyInfo.key}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
