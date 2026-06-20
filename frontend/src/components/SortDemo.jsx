import { useState, useEffect } from 'react';

const KEY_LABELS = { 'srt:numbers': '🔢 numbers (list)', 'srt:names': '🔤 names (set)', 'srt:scores': '📊 scores (list)' };

export default function SortDemo() {
  const [keys, setKeys] = useState([]);
  const [selectedKey, setSelectedKey] = useState('srt:numbers');
  const [order, setOrder] = useState('ASC');
  const [alpha, setAlpha] = useState(false);
  const [limitOffset, setLimitOffset] = useState('');
  const [limitCount, setLimitCount] = useState('');
  const [storeKey, setStoreKey] = useState('');
  const [result, setResult] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/sort/seed', { method: 'POST' });
    loadKeys();
  }

  async function loadKeys() {
    const r = await fetch('/api/sort/keys').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function runSort() {
    const body = {
      key: selectedKey, order, alpha,
      ...(limitOffset !== '' && limitCount !== '' ? { offset: Number(limitOffset), count: Number(limitCount) } : {}),
      ...(storeKey ? { store: storeKey } : {}),
    };
    const r = await fetch('/api/sort/sort', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());
    setResult(r);
    setLog(l => [{ cmd: r.command, res: JSON.stringify(r.result?.slice(0, 5)) + (r.result?.length > 5 ? '…' : ''), ts: Date.now() }, ...l.slice(0, 7)]);
    if (storeKey) loadKeys();
  }

  useEffect(() => { seed(); }, []);

  const currentKey = keys.find(k => k.key === selectedKey);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">↕ SORT</h2>
        <p className="text-slate-400 text-xs">SORT key [ASC|DESC] [ALPHA] [LIMIT offset count] [STORE dest] — Sort lists and sets</p>
      </div>

      {/* Key viewer */}
      <div className="grid grid-cols-3 gap-3">
        {keys.map(k => (
          <div key={k.key} onClick={() => setSelectedKey(k.key)}
            className={`bg-slate-800 rounded-xl border p-3 cursor-pointer transition-colors ${selectedKey === k.key ? 'border-violet-600 ring-1 ring-violet-500' : 'border-slate-700 hover:border-slate-600'}`}>
            <div className="text-slate-400 text-xs font-semibold mb-1">{KEY_LABELS[k.key] || k.key}</div>
            <div className="flex flex-wrap gap-1">
              {(k.members || []).map((m, i) => (
                <span key={i} className="bg-slate-700 text-slate-300 text-xs px-1.5 py-0.5 rounded font-mono">{m}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* SORT options */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">SORT Options</div>
        <div className="grid grid-cols-4 gap-4">
          <div>
            <div className="text-slate-500 text-xs mb-1">Order</div>
            <div className="flex gap-1">
              {['ASC', 'DESC'].map(o => (
                <button key={o} onClick={() => setOrder(o)}
                  className={`flex-1 text-xs py-1.5 rounded-lg font-mono ${order === o ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}>{o}</button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-xs mb-1">ALPHA</div>
            <button onClick={() => setAlpha(!alpha)}
              className={`w-full text-xs py-1.5 rounded-lg font-mono ${alpha ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}>
              {alpha ? '✓ ALPHA' : 'ALPHA'}
            </button>
          </div>
          <div>
            <div className="text-slate-500 text-xs mb-1">LIMIT offset / count</div>
            <div className="flex gap-1">
              <input value={limitOffset} onChange={e => setLimitOffset(e.target.value)} placeholder="0"
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
              <input value={limitCount} onChange={e => setLimitCount(e.target.value)} placeholder="5"
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            </div>
          </div>
          <div>
            <div className="text-slate-500 text-xs mb-1">STORE dest</div>
            <input value={storeKey} onChange={e => setStoreKey(e.target.value)} placeholder="srt:result"
              className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
          </div>
        </div>
        <button onClick={runSort}
          className="mt-4 w-full bg-violet-700 hover:bg-violet-600 text-white text-sm py-2 rounded-lg font-mono">
          SORT {selectedKey} {order}{alpha ? ' ALPHA' : ''}{limitOffset !== '' ? ` LIMIT ${limitOffset} ${limitCount}` : ''}{storeKey ? ` STORE ${storeKey}` : ''}
        </button>
      </div>

      {result && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-xs font-bold mb-2">{result.command}</div>
          <div className="flex flex-wrap gap-1.5">
            {(result.result || []).map((v, i) => (
              <span key={i} className="bg-emerald-900/40 border border-emerald-700/40 text-emerald-300 font-mono text-xs px-2 py-1 rounded">
                <span className="text-slate-500 mr-1">{i + 1}.</span>{v}
              </span>
            ))}
          </div>
          {storeKey && <div className="text-slate-400 text-xs mt-2">Stored {result.result?.length} items to <span className="font-mono text-violet-300">{storeKey}</span></div>}
        </div>
      )}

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
