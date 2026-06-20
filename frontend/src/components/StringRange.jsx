import { useState, useEffect } from 'react';

export default function StringRange() {
  const [keys, setKeys] = useState([]);
  const [selected, setSelected] = useState('sr:text');
  const [grStart, setGrStart] = useState('0');
  const [grEnd, setGrEnd] = useState('4');
  const [srOffset, setSrOffset] = useState('7');
  const [srValue, setSrValue] = useState('Valkey');
  const [incrKey, setIncrKey] = useState('sr:counter');
  const [incrBy, setIncrBy] = useState('10');
  const [incrFloat, setIncrFloat] = useState('0.5');
  const [exSec, setExSec] = useState('60');
  const [log, setLog] = useState([]);
  const [result, setResult] = useState(null);

  async function seed() {
    await fetch('/api/string-range/seed', { method: 'POST' });
    loadValues();
  }

  async function loadValues() {
    const r = await fetch('/api/string-range/values').then(r => r.json());
    setKeys(r.keys || []);
  }

  function addLog(cmd, res) {
    setLog(l => [{ cmd, res: JSON.stringify(res), ts: Date.now() }, ...l.slice(0, 8)]);
  }

  async function getrange() {
    const r = await fetch(`/api/string-range/getrange?key=${selected}&start=${grStart}&end=${grEnd}`).then(r => r.json());
    setResult({ label: 'GETRANGE result', value: r.result, command: r.command });
    addLog(r.command, r.result);
  }

  async function setrange() {
    const r = await fetch('/api/string-range/setrange', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: selected, offset: Number(srOffset), value: srValue }),
    }).then(r => r.json());
    setResult({ label: 'SETRANGE result', value: r.newValue, command: r.command });
    addLog(r.command, r.newValue);
    loadValues();
  }

  async function getdel() {
    const r = await fetch(`/api/string-range/getdel?key=${selected}`).then(r => r.json());
    setResult({ label: 'GETDEL result', value: r.value, command: r.command });
    addLog(r.command, r.value);
    loadValues();
  }

  async function getex() {
    const r = await fetch(`/api/string-range/getex?key=${selected}&ex=${exSec}`).then(r => r.json());
    setResult({ label: 'GETEX result', value: r.value, command: r.command, pttl: r.pttl });
    addLog(r.command, `val="${r.value}" pttl=${r.pttl}`);
    loadValues();
  }

  async function incr(type) {
    const body = type === 'float' ? { float: Number(incrFloat) } : type === 'by' ? { key: incrKey, by: Number(incrBy) } : { key: incrKey };
    const r = await fetch('/api/string-range/incr', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());
    setResult({ label: 'INCR result', value: r.result, command: r.command });
    addLog(r.command, r.result);
    loadValues();
  }

  useEffect(() => { seed(); }, []);

  const selectedKey = keys.find(k => k.key === selected);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔤 String Range</h2>
        <p className="text-slate-400 text-xs">GETRANGE · SETRANGE · GETDEL · GETEX · INCR · INCRBY · INCRBYFLOAT</p>
      </div>

      {/* Key selector */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Demo Keys</div>
        <div className="flex gap-2 flex-wrap mb-2">
          {keys.map(k => (
            <button key={k.key} onClick={() => setSelected(k.key)}
              className={`text-xs px-3 py-1.5 rounded-lg font-mono border transition-colors ${selected === k.key ? 'bg-violet-700 border-violet-500 text-white' : 'bg-slate-700 border-slate-600 text-slate-300 hover:text-white'}`}>
              {k.label}: <span className="text-yellow-300 truncate max-w-24 inline-block align-bottom">{String(k.value || 'nil').slice(0, 20)}{String(k.value || '').length > 20 ? '…' : ''}</span>
            </button>
          ))}
        </div>
        <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">↺ Reset</button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* GETRANGE */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">GETRANGE</div>
          <div className="text-slate-400 text-xs mb-2">Substring by byte index (0-based, -1=end)</div>
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            <div><div className="text-slate-500 text-xs mb-0.5">start</div><input value={grStart} onChange={e => setGrStart(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" /></div>
            <div><div className="text-slate-500 text-xs mb-0.5">end</div><input value={grEnd} onChange={e => setGrEnd(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" /></div>
            <div className="flex items-end"><button onClick={getrange} className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Run</button></div>
          </div>
        </div>

        {/* SETRANGE */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">SETRANGE</div>
          <div className="text-slate-400 text-xs mb-2">Overwrite bytes at offset</div>
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            <div><div className="text-slate-500 text-xs mb-0.5">offset</div><input value={srOffset} onChange={e => setSrOffset(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" /></div>
            <div><div className="text-slate-500 text-xs mb-0.5">value</div><input value={srValue} onChange={e => setSrValue(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" /></div>
            <div className="flex items-end"><button onClick={setrange} className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Run</button></div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* GETDEL */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">GETDEL</div>
          <div className="text-slate-400 text-xs mb-3">Get and atomically delete</div>
          <button onClick={getdel} className="w-full bg-red-700 hover:bg-red-600 text-white text-xs py-1.5 rounded-lg">GETDEL {selected.replace('sr:', '')}</button>
        </div>

        {/* GETEX */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">GETEX</div>
          <div className="text-slate-400 text-xs mb-2">Get and set/refresh TTL</div>
          <div className="flex gap-2">
            <input value={exSec} onChange={e => setExSec(e.target.value)} placeholder="sec" className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={getex} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">GETEX</button>
          </div>
        </div>

        {/* INCR */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">INCR family</div>
          <div className="flex flex-col gap-1.5">
            <button onClick={() => incr('plain')} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs py-1 rounded font-mono">INCR sr:counter</button>
            <div className="flex gap-1.5">
              <input value={incrBy} onChange={e => setIncrBy(e.target.value)} className="w-14 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
              <button onClick={() => incr('by')} className="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-xs py-1 rounded font-mono">INCRBY</button>
            </div>
            <div className="flex gap-1.5">
              <input value={incrFloat} onChange={e => setIncrFloat(e.target.value)} className="w-14 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
              <button onClick={() => incr('float')} className="flex-1 bg-orange-700 hover:bg-orange-600 text-white text-xs py-1 rounded font-mono">INCRBYFLOAT</button>
            </div>
          </div>
        </div>
      </div>

      {result && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-xs mb-1">{result.command}</div>
          <div className="text-emerald-300 font-mono text-lg font-bold">"{result.value}"</div>
          {result.pttl !== undefined && <div className="text-slate-400 text-xs mt-1">pttl: {result.pttl}ms</div>}
        </div>
      )}

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
