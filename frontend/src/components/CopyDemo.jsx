import { useState, useEffect } from 'react';

const SRC_KEYS = ['cpy:src:string', 'cpy:src:hash', 'cpy:src:list', 'cpy:src:set'];
const TYPE_COLORS = { string: 'text-yellow-300', hash: 'text-blue-300', list: 'text-emerald-300', set: 'text-pink-300' };

function renderValue(type, value) {
  if (type === 'string') return <span className="font-mono">{String(value)}</span>;
  if (type === 'hash') return <span className="font-mono text-xs">{JSON.stringify(value)}</span>;
  if (type === 'list' || type === 'set') return <span className="font-mono text-xs">[{(value || []).join(', ')}]</span>;
  return <span>{JSON.stringify(value)}</span>;
}

export default function CopyDemo() {
  const [keys, setKeys] = useState([]);
  const [srcKey, setSrcKey] = useState('cpy:src:string');
  const [destKey, setDestKey] = useState('cpy:dst:string');
  const [replace, setReplace] = useState(false);
  const [copyResult, setCopyResult] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/copy/seed', { method: 'POST' });
    loadKeys();
  }

  async function loadKeys() {
    const r = await fetch('/api/copy/keys').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function runCopy() {
    const r = await fetch('/api/copy/copy', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: srcKey, dest: destKey, replace }),
    }).then(r => r.json());
    setCopyResult(r);
    setLog(l => [{ cmd: r.command, res: r.copied ? `copied → ${r.dest}` : r.error || 'dest exists (use REPLACE)', ts: Date.now() }, ...l.slice(0, 7)]);
    loadKeys();
  }

  async function deleteKey(k) {
    await fetch(`/api/copy/key?key=${encodeURIComponent(k)}`, { method: 'DELETE' });
    loadKeys();
    if (copyResult?.dest === k) setCopyResult(null);
  }

  useEffect(() => { seed(); }, []);

  const srcKeys = keys.filter(k => k.key.startsWith('cpy:src:'));
  const dstKeys = keys.filter(k => k.key.startsWith('cpy:dst:'));

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📋 COPY</h2>
        <p className="text-slate-400 text-xs">COPY src dst [REPLACE] — Atomically copy keys preserving type and value</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Sources */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-slate-400 text-xs font-semibold uppercase">Source Keys</div>
            <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-2 py-0.5 rounded-lg">↺</button>
          </div>
          <div className="space-y-2">
            {srcKeys.map(k => (
              <div key={k.key} onClick={() => { setSrcKey(k.key); setDestKey(k.key.replace('src', 'dst')); }}
                className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${srcKey === k.key ? 'border-violet-600 bg-violet-900/20' : 'border-slate-700 hover:border-slate-600 bg-slate-900'}`}>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono font-bold ${TYPE_COLORS[k.type] || 'text-slate-300'}`}>{k.type}</span>
                  <span className="font-mono text-xs text-slate-300">{k.key}</span>
                </div>
                <div className="text-slate-400 text-xs mt-0.5 truncate">{renderValue(k.type, k.value)}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Destination */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Destination Keys</div>
          {dstKeys.length === 0 && <p className="text-slate-500 text-xs mb-2">No copies yet.</p>}
          <div className="space-y-2 mb-3">
            {dstKeys.map(k => (
              <div key={k.key} className="rounded-lg border border-emerald-700/40 bg-emerald-900/10 p-2.5 flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-mono font-bold ${TYPE_COLORS[k.type] || 'text-slate-300'}`}>{k.type}</span>
                    <span className="font-mono text-xs text-slate-300">{k.key}</span>
                  </div>
                  <div className="text-slate-400 text-xs mt-0.5 truncate">{renderValue(k.type, k.value)}</div>
                </div>
                <button onClick={() => deleteKey(k.key)} className="text-red-400 hover:text-red-300 text-xs ml-2 shrink-0">✕</button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* COPY operation */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">COPY Operation</div>
        <div className="flex gap-3 items-center flex-wrap">
          <div>
            <div className="text-slate-500 text-xs mb-0.5">Source</div>
            <select value={srcKey} onChange={e => setSrcKey(e.target.value)}
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono">
              {SRC_KEYS.map(k => <option key={k}>{k}</option>)}
            </select>
          </div>
          <div className="text-slate-400 text-xl">→</div>
          <div>
            <div className="text-slate-500 text-xs mb-0.5">Destination</div>
            <input value={destKey} onChange={e => setDestKey(e.target.value)}
              className="bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono w-40" />
          </div>
          <button onClick={() => setReplace(!replace)}
            className={`text-xs px-3 py-1.5 rounded-lg font-mono self-end ${replace ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}>
            {replace ? '✓ REPLACE' : 'REPLACE'}
          </button>
          <button onClick={runCopy} className="bg-emerald-700 hover:bg-emerald-600 text-white text-xs px-6 py-1.5 rounded-lg self-end font-mono">COPY</button>
        </div>
        {copyResult && (
          <div className={`mt-3 rounded p-2 text-xs font-mono ${copyResult.copied ? 'bg-emerald-900/30 text-emerald-300' : 'bg-red-900/30 text-red-400'}`}>
            {copyResult.copied ? `✓ Copied to ${copyResult.dest} (type: ${copyResult.type})` : '✗ ' + (copyResult.error || 'Destination exists. Enable REPLACE to overwrite.')}
          </div>
        )}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
