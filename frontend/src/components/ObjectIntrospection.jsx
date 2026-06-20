import { useState, useEffect } from 'react';

const ENCODING_COLORS = {
  int: 'bg-violet-900/40 border-violet-600/50 text-violet-300',
  embstr: 'bg-blue-900/40 border-blue-600/50 text-blue-300',
  raw: 'bg-orange-900/40 border-orange-600/50 text-orange-300',
  listpack: 'bg-emerald-900/40 border-emerald-600/50 text-emerald-300',
  ziplist: 'bg-emerald-900/40 border-emerald-600/50 text-emerald-300',
  hashtable: 'bg-red-900/40 border-red-600/50 text-red-300',
  skiplist: 'bg-yellow-900/40 border-yellow-600/50 text-yellow-300',
  intset: 'bg-pink-900/40 border-pink-600/50 text-pink-300',
  quicklist: 'bg-cyan-900/40 border-cyan-600/50 text-cyan-300',
  default: 'bg-slate-700/40 border-slate-600 text-slate-300',
};

function encColor(enc) {
  return ENCODING_COLORS[enc] || ENCODING_COLORS.default;
}

const ENCODING_NOTES = {
  int: 'integer value stored as actual integer — most compact',
  embstr: 'short string (≤44 bytes) stored inline with object header',
  raw: 'long string stored as separate allocation',
  listpack: 'compact sequential encoding for small hashes/sets/zsets',
  ziplist: 'legacy compact encoding (replaced by listpack in v7.2)',
  hashtable: 'hash table encoding when keys > 128 or values > 64 bytes',
  skiplist: 'skip list used when zset entries > 128 or values > 64 bytes',
  intset: 'compact array of integers used for small integer-only sets',
  quicklist: 'linked list of listpack nodes for large lists',
};

export default function ObjectIntrospection() {
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/object-intro/seed', { method: 'POST' });
    loadAll();
  }

  async function loadAll() {
    const r = await fetch('/api/object-intro/all').then(r => r.json());
    setItems(r.objects || []);
  }

  async function loadDetail(key) {
    const [enc, rc] = await Promise.all([
      fetch(`/api/object-intro/encoding/${encodeURIComponent(key)}`).then(r => r.json()),
      fetch(`/api/object-intro/refcount/${encodeURIComponent(key)}`).then(r => r.json()),
    ]);
    const detail = { key, encoding: enc.encoding, refcount: rc.refcount, type: enc.type };
    setSelected(detail);
    setLog(l => [
      { cmd: `OBJECT ENCODING ${key}`, result: enc.encoding, ts: Date.now() },
      { cmd: `OBJECT REFCOUNT ${key}`, result: String(rc.refcount), ts: Date.now() - 1 },
      ...l.slice(0, 6),
    ]);
  }

  useEffect(() => { seed(); }, []);

  const grouped = items.reduce((acc, item) => {
    (acc[item.type] = acc[item.type] || []).push(item);
    return acc;
  }, {});

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📊 Object Introspection</h2>
        <p className="text-slate-400 text-xs">OBJECT ENCODING · OBJECT REFCOUNT · OBJECT IDLETIME — How Valkey stores data internally</p>
      </div>

      <div className="flex gap-2">
        <button onClick={seed} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">🌱 Reseed</button>
        <button onClick={loadAll} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">↻ Refresh</button>
      </div>

      {/* Encoding legend */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Encoding Types</div>
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(ENCODING_NOTES).map(enc => (
            <span key={enc} className={`text-xs px-2 py-0.5 rounded border font-mono ${encColor(enc)}`}>{enc}</span>
          ))}
        </div>
      </div>

      {/* Grouped cards */}
      {Object.entries(grouped).map(([type, objs]) => (
        <div key={type}>
          <div className="text-slate-500 text-xs font-semibold uppercase mb-2 ml-1">{type}</div>
          <div className="grid grid-cols-4 gap-2">
            {objs.map(obj => (
              <div key={obj.key} onClick={() => loadDetail(obj.key)}
                className={`rounded-xl border p-3 cursor-pointer transition-all hover:brightness-125 ${encColor(obj.encoding)} ${selected?.key === obj.key ? 'ring-2 ring-white/40' : ''}`}>
                <div className="font-mono text-xs font-bold mb-1 truncate">{obj.key.replace(/^obj:/, '')}</div>
                <div className="text-xs opacity-80 mb-1">enc: <b className="font-mono">{obj.encoding}</b></div>
                {obj.idletime !== undefined && <div className="text-xs opacity-60">idle: {obj.idletime}s</div>}
                {obj.refcount !== undefined && <div className="text-xs opacity-60">refs: {obj.refcount}</div>}
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Detail panel */}
      {selected && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex items-start justify-between mb-2">
            <div>
              <div className="text-white font-mono font-bold">{selected.key}</div>
              <div className="text-slate-400 text-xs">{selected.type}</div>
            </div>
            <button onClick={() => setSelected(null)} className="text-slate-500 text-xs hover:text-white">✕</button>
          </div>
          <div className="grid grid-cols-3 gap-3 mb-3">
            {[
              { label: 'OBJECT ENCODING', val: selected.encoding, color: 'text-violet-300' },
              { label: 'OBJECT REFCOUNT', val: selected.refcount, color: 'text-blue-300' },
              { label: 'OBJECT IDLETIME', val: `${selected.idletime ?? '–'}s`, color: 'text-emerald-300' },
            ].map(f => (
              <div key={f.label} className="bg-slate-900 rounded-lg p-3 text-center">
                <div className="text-slate-500 text-xs mb-1">{f.label}</div>
                <div className={`font-mono font-bold text-lg ${f.color}`}>{f.val}</div>
              </div>
            ))}
          </div>
          {ENCODING_NOTES[selected.encoding] && (
            <div className="bg-slate-900 rounded p-3 text-xs text-slate-300">
              <span className={`font-mono font-bold mr-2 ${encColor(selected.encoding).split(' ')[2]}`}>{selected.encoding}</span>
              {ENCODING_NOTES[selected.encoding]}
            </div>
          )}
        </div>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
