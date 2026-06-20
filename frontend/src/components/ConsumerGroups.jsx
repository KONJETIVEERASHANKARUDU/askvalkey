import { useState, useEffect } from 'react';

const CONSUMERS = ['worker-1', 'worker-2', 'worker-3'];
const ITEMS = ['Pizza', 'Burger', 'Sushi', 'Tacos', 'Pasta', 'Ramen', 'Salad', 'Steak'];

export default function ConsumerGroups() {
  const [info, setInfo] = useState(null);
  const [pending, setPending] = useState({ total: 0, details: [] });
  const [consumed, setConsumed] = useState([]);
  const [consumer, setConsumer] = useState('worker-1');
  const [newItem, setNewItem] = useState('Pizza');
  const [loading, setLoading] = useState('');
  const [log, setLog] = useState([]);

  const addLog = (cmd, res) => setLog(l => [{ cmd, res, ts: Date.now() }, ...l.slice(0, 14)]);

  async function setup() {
    setLoading('setup');
    const res = await fetch('/api/consumer-groups/setup', { method: 'POST' }).then(r => r.json());
    addLog(`XGROUP CREATE cg:orders processors 0 MKSTREAM`, `stream length: ${res.messages}`);
    setLoading('');
    loadInfo();
  }

  async function produce() {
    const qty = Math.ceil(Math.random() * 5);
    const res = await fetch('/api/consumer-groups/produce', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ item: newItem, qty }),
    }).then(r => r.json());
    addLog(`XADD cg:orders * item ${newItem} qty ${qty} status pending`, `id: ${res.id}`);
    loadInfo();
  }

  async function consume() {
    setLoading('consume');
    const res = await fetch('/api/consumer-groups/consume', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consumer, count: 2 }),
    }).then(r => r.json());
    setLoading('');
    if (res.messages?.length) {
      setConsumed(c => [...res.messages.map(m => ({ ...m, consumer })), ...c].slice(0, 20));
      addLog(`XREADGROUP GROUP processors ${consumer} COUNT 2 STREAMS cg:orders >`, `${res.messages.length} messages`);
    } else {
      addLog(`XREADGROUP GROUP processors ${consumer} COUNT 2 STREAMS cg:orders >`, 'no new messages');
    }
    loadPending();
  }

  async function ack(ids) {
    await fetch('/api/consumer-groups/ack', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consumer, ids }),
    });
    addLog(`XACK cg:orders processors ${ids.join(' ')}`, `acknowledged ${ids.length}`);
    setConsumed(c => c.filter(m => !ids.includes(m.id)));
    loadPending();
  }

  async function loadInfo() {
    const res = await fetch('/api/consumer-groups/info').then(r => r.json());
    setInfo(res);
  }

  async function loadPending() {
    const res = await fetch('/api/consumer-groups/pending').then(r => r.json());
    setPending(res);
  }

  useEffect(() => { loadInfo(); loadPending(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⚙️ Consumer Groups</h2>
        <p className="text-slate-400 text-xs">XGROUP CREATE · XREADGROUP · XACK · XPENDING — Competing consumers</p>
      </div>

      {/* Setup + produce */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <button onClick={setup} disabled={loading === 'setup'}
            className="bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white text-sm px-4 py-2 rounded-lg font-medium">
            {loading === 'setup' ? '…' : '🚀 Setup Group'}
          </button>
          <div className="flex gap-2 items-center">
            <select value={newItem} onChange={e => setNewItem(e.target.value)}
              className="bg-slate-700 text-slate-200 rounded px-2 py-1.5 text-sm border border-slate-600">
              {ITEMS.map(i => <option key={i} value={i}>{i}</option>)}
            </select>
            <button onClick={produce}
              className="bg-emerald-700 hover:bg-emerald-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium">
              XADD Order
            </button>
          </div>
        </div>
        {info && (
          <div className="mt-3 flex gap-4 text-sm text-slate-400">
            <span>Stream length: <span className="text-white font-bold">{info.length}</span></span>
            <span>Pending: <span className="text-orange-400 font-bold">{pending.total}</span></span>
          </div>
        )}
      </div>

      {/* Consumer read */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Consume as Worker</div>
        <div className="flex gap-2 mb-3">
          {CONSUMERS.map(c => (
            <button key={c} onClick={() => setConsumer(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${consumer === c ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {c}
            </button>
          ))}
          <button onClick={consume} disabled={loading === 'consume'}
            className="ml-auto bg-blue-700 hover:bg-blue-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            XREADGROUP
          </button>
        </div>

        {consumed.length > 0 && (
          <div className="flex flex-col gap-1">
            {consumed.slice(0, 10).map(m => (
              <div key={m.id} className="flex items-center gap-2 bg-slate-900 rounded p-2 text-xs">
                <span className="text-slate-500 font-mono text-xs truncate max-w-[120px]">{m.id}</span>
                <span className="text-violet-300">{m.item}</span>
                <span className="text-slate-400">×{m.qty}</span>
                <span className="text-blue-400 text-xs">{m.consumer}</span>
                <button onClick={() => ack([m.id])}
                  className="ml-auto bg-emerald-800 hover:bg-emerald-700 text-emerald-300 text-xs px-2 py-0.5 rounded">
                  XACK
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pending */}
      {pending.details?.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-orange-700/40 p-4">
          <div className="text-orange-400 text-xs font-semibold uppercase mb-2">Pending (unacknowledged)</div>
          {pending.details.slice(0, 5).map((d, i) => (
            <div key={i} className="text-xs text-slate-400 font-mono mb-1">
              id: <span className="text-orange-300">{Array.isArray(d) ? d[0] : d}</span>
            </div>
          ))}
        </div>
      )}

      {/* Log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Click Setup to start…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300 truncate">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
