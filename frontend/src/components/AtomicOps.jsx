import { useState, useEffect } from 'react';

export default function AtomicOps() {
  const [keys, setKeys] = useState({});
  const [cmdLog, setCmdLog] = useState([]);
  const [appendVal, setAppendVal] = useState(', World');
  const [rangeKey, setRangeKey] = useState('atomic:greeting');
  const [rangeStart, setRangeStart] = useState(0);
  const [rangeEnd, setRangeEnd] = useState(4);
  const [offsetVal, setOffsetVal] = useState('Hey');
  const [offset, setOffset] = useState(0);
  const [floatInc, setFloatInc] = useState(0.01);

  async function loadAll() {
    const r = await fetch('/api/atomic/all').then(r => r.json());
    setKeys(r.keys || {});
  }

  async function seed() {
    await fetch('/api/atomic/seed', { method: 'POST' });
    loadAll();
  }

  async function post(endpoint, body) {
    const r = await fetch(`/api/atomic/${endpoint}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
    }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: JSON.stringify(r.result ?? r.value ?? r.newLength), ts: Date.now() }, ...l.slice(0, 8)]);
    loadAll();
    return r;
  }

  async function get(endpoint) {
    const r = await fetch(`/api/atomic/${endpoint}`).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: JSON.stringify(r.result), ts: Date.now() }, ...l.slice(0, 8)]);
    return r;
  }

  useEffect(() => { seed(); }, []);

  const OP_CARDS = [
    {
      title: 'APPEND', desc: 'Append to string, returns new length',
      action: () => post('append', { key: 'atomic:greeting', value: appendVal }),
      inputs: <input value={appendVal} onChange={e => setAppendVal(e.target.value)} placeholder="append value"
        className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs mt-1" />,
    },
    {
      title: 'GETRANGE', desc: 'Substring by index range',
      action: () => get(`getrange?key=${rangeKey}&start=${rangeStart}&end=${rangeEnd}`),
      inputs: (
        <div className="flex gap-1 mt-1">
          <input type="number" value={rangeStart} onChange={e => setRangeStart(e.target.value)} placeholder="start"
            className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
          <input type="number" value={rangeEnd} onChange={e => setRangeEnd(e.target.value)} placeholder="end"
            className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
        </div>
      ),
    },
    {
      title: 'SETRANGE', desc: 'Overwrite part of string at offset',
      action: () => post('setrange', { key: 'atomic:greeting', offset: parseInt(offset), value: offsetVal }),
      inputs: (
        <div className="flex gap-1 mt-1">
          <input type="number" value={offset} onChange={e => setOffset(e.target.value)} placeholder="offset"
            className="w-16 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
          <input value={offsetVal} onChange={e => setOffsetVal(e.target.value)} placeholder="replacement"
            className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs" />
        </div>
      ),
    },
    {
      title: 'INCRBYFLOAT', desc: 'Floating point increment (no race condition)',
      action: () => post('incrbyfloat', { key: 'atomic:price', increment: parseFloat(floatInc) }),
      inputs: <input type="number" step="0.01" value={floatInc} onChange={e => setFloatInc(e.target.value)}
        className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1 text-xs mt-1" />,
    },
    {
      title: 'GETEX', desc: 'GET + set expiry atomically (Valkey 6.2+)',
      action: () => post('getex', { key: 'atomic:counter', ex: 30 }),
    },
    {
      title: 'GETDEL', desc: 'GET + DELETE atomically — consume-once pattern',
      action: async () => {
        const r = await post('getdel', { key: 'atomic:counter' });
        loadAll();
      },
    },
  ];

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">✂️ Atomic String Ops</h2>
        <p className="text-slate-400 text-xs">APPEND · SETRANGE · GETRANGE · INCRBYFLOAT · GETDEL · GETEX — Atomic single-command mutations</p>
      </div>

      {/* Live values */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-slate-400 text-xs font-semibold uppercase">Live Values</div>
          <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">Reset</button>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {Object.entries(keys).map(([k, v]) => (
            <div key={k} className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs font-mono">{k}</div>
              <div className="text-emerald-300 font-mono text-sm font-bold truncate">{v ?? '(deleted)'}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Op cards */}
      <div className="grid grid-cols-2 gap-3">
        {OP_CARDS.map(card => (
          <div key={card.title} className="bg-slate-800 rounded-xl border border-slate-700 p-3">
            <div className="font-mono text-violet-300 text-sm font-bold">{card.title}</div>
            <div className="text-slate-400 text-xs mb-2">{card.desc}</div>
            {card.inputs}
            <button onClick={card.action}
              className="mt-2 bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg w-full">
              Run {card.title}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Run any operation above…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
