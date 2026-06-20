import { useState, useEffect } from 'react';

const USERS = ['txn:alice', 'txn:bob', 'txn:charlie', 'txn:dave'];
const COLORS = { alice:'bg-violet-700', bob:'bg-blue-700', charlie:'bg-emerald-700', dave:'bg-orange-700' };

export default function Transactions() {
  const [balances, setBalances] = useState({});
  const [txLog, setTxLog] = useState({});
  const [from, setFrom] = useState('alice');
  const [to, setTo] = useState('bob');
  const [amount, setAmount] = useState(10);
  const [cmdLog, setCmdLog] = useState([]);
  const [watchResult, setWatchResult] = useState(null);

  async function loadBalances() {
    const r = await fetch('/api/transactions/balances').then(r => r.json());
    setBalances(r.balances || {});
    setTxLog(r.txLog || {});
  }

  async function transfer() {
    const r = await fetch('/api/transactions/transfer', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: `txn:${from}`, to: `txn:${to}`, amount }),
    }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: `${from}: ${r.from_balance} | ${to}: ${r.to_balance}`, ts: Date.now() }, ...l.slice(0, 7)]);
    loadBalances();
  }

  async function watchDemo() {
    const r = await fetch('/api/transactions/watch', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json());
    setWatchResult(r);
    setCmdLog(l => [{ cmd: r.command, result: `Status: ${r.status} ${r.newValue !== undefined ? `→ ${r.newValue}` : ''}`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function discard() {
    const r = await fetch('/api/transactions/discard', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(r => r.json());
    setCmdLog(l => [{ cmd: r.command, result: r.result, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function reset() {
    await fetch('/api/transactions/reset', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    loadBalances();
  }

  useEffect(() => { loadBalances(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔀 Transactions</h2>
        <p className="text-slate-400 text-xs">MULTI · EXEC · DISCARD · WATCH — Atomic command groups + optimistic locking</p>
      </div>

      {/* Wallet balances */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Wallets</div>
          <button onClick={reset} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">Reset to $100</button>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {USERS.map(u => {
            const name = u.replace('txn:', '');
            return (
              <div key={u} className={`rounded-xl p-3 ${COLORS[name]} bg-opacity-30 border border-slate-700`}>
                <div className="text-slate-300 text-xs capitalize">{name}</div>
                <div className="text-white font-bold text-2xl">${balances[name] ?? '…'}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Transfer */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">MULTI/EXEC Transfer</div>
        <div className="grid grid-cols-3 gap-3 mb-3">
          <div>
            <label className="text-slate-400 text-xs">From</label>
            <select value={from} onChange={e => setFrom(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-sm mt-1">
              {['alice','bob','charlie','dave'].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs">To</label>
            <select value={to} onChange={e => setTo(e.target.value)} className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-sm mt-1">
              {['alice','bob','charlie','dave'].filter(n => n !== from).map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs">Amount $</label>
            <input type="number" value={amount} min={1} max={100} onChange={e => setAmount(parseInt(e.target.value))}
              className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-sm mt-1" />
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={transfer} className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            MULTI/EXEC Transfer
          </button>
          <button onClick={watchDemo} className="bg-orange-800/60 hover:bg-orange-700/80 text-orange-200 text-sm px-4 py-1.5 rounded-lg">
            WATCH Demo
          </button>
          <button onClick={discard} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-4 py-1.5 rounded-lg">
            DISCARD Demo
          </button>
        </div>
      </div>

      {/* Tx Log + WATCH result */}
      <div className="grid grid-cols-2 gap-4">
        {watchResult && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-2">WATCH Result</div>
            <div className={`text-sm font-bold mb-1 ${watchResult.status === 'OK' ? 'text-emerald-400' : 'text-red-400'}`}>{watchResult.status}</div>
            <div className="text-slate-400 text-xs">{watchResult.reason || `Counter: ${watchResult.newValue}`}</div>
          </div>
        )}
        {Object.keys(txLog).length > 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Tx History (HINCRBY)</div>
            {Object.entries(txLog).map(([k, v]) => (
              <div key={k} className="flex justify-between text-xs mb-1">
                <span className="text-slate-300 font-mono">{k}</span>
                <span className="text-emerald-400 font-bold">×{v}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.length === 0 && <p className="text-slate-500 text-xs">Run a transfer to see MULTI/EXEC commands…</p>}
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-2">
            <div className="font-mono text-xs text-violet-300 whitespace-pre">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
