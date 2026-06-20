import { useState, useEffect } from 'react';

const PRESETS = [
  { id: 'alice', name: 'Alice' },
  { id: 'bob', name: 'Bob' },
  { id: 'charlie', name: 'Charlie' },
];

export default function DigitalWallet() {
  const [wallets, setWallets] = useState([]);
  const [selected, setSelected] = useState(null);
  const [walletData, setWalletData] = useState(null);
  const [from, setFrom] = useState('alice');
  const [to, setTo] = useState('bob');
  const [amount, setAmount] = useState('50');
  const [desc, setDesc] = useState('Payment');
  const [msg, setMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadAll = async () => {
    const r = await fetch('/api/wallet/list/all').catch(() => null);
    if (r?.ok) setWallets(await r.json());
  };

  const loadWallet = async (id) => {
    const r = await fetch(`/api/wallet/${id}`).catch(() => null);
    if (r?.ok) setWalletData(await r.json());
  };

  useEffect(() => { loadAll(); }, []);
  useEffect(() => { if (selected) loadWallet(selected); }, [selected]);

  const createAll = async () => {
    setLoading(true);
    for (const p of PRESETS) {
      await fetch('/api/wallet/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: p.id, initialBalance: 1000 }),
      }).catch(() => {});
    }
    await loadAll();
    setLoading(false);
    setMsg({ type: 'ok', text: 'Wallets created with 1000 VC each' });
  };

  const transfer = async () => {
    const amt = parseFloat(amount);
    if (!from || !to || !amt || from === to) return setMsg({ type: 'err', text: 'Invalid transfer' });
    setLoading(true);
    try {
      const r = await fetch('/api/wallet/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from, to, amount: amt, description: desc }),
      });
      const d = await r.json();
      if (!r.ok) return setMsg({ type: 'err', text: d.error });
      setMsg({ type: 'ok', text: `Transferred ${amt} VC: ${from} → ${to}` });
      await loadAll();
      if (selected) await loadWallet(selected);
    } catch (e) {
      setMsg({ type: 'err', text: 'Transfer failed' });
    }
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Digital Wallet</h2>
        <p className="text-slate-400 text-sm">Atomic balance transfer — Lua script on Valkey <code className="text-emerald-400">HSET</code> / <code className="text-emerald-400">HGET</code></p>
      </div>

      {msg && (
        <div className={`px-4 py-2 rounded-lg text-sm ${msg.type === 'ok' ? 'bg-emerald-900/40 border border-emerald-700 text-emerald-300' : 'bg-red-900/40 border border-red-700 text-red-300'}`}>
          {msg.text}
          <button className="ml-3 text-xs opacity-60 hover:opacity-100" onClick={() => setMsg(null)}>✕</button>
        </div>
      )}

      {/* Wallet list */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {wallets.length === 0 ? (
          <div className="md:col-span-3 bg-slate-800 rounded-xl p-6 text-center">
            <p className="text-slate-400 mb-4">No wallets yet. Create demo wallets to get started.</p>
            <button onClick={createAll} disabled={loading} className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-medium">
              Create Demo Wallets
            </button>
          </div>
        ) : wallets.map((w) => (
          <button
            key={w.userId}
            onClick={() => { setSelected(w.userId === selected ? null : w.userId); }}
            className={`text-left bg-slate-800 rounded-xl p-4 border-2 transition-all ${selected === w.userId ? 'border-violet-500' : 'border-transparent hover:border-slate-600'}`}
          >
            <div className="flex justify-between items-start">
              <div>
                <div className="text-white font-semibold capitalize">{w.userId}</div>
                <div className="text-slate-500 text-xs mt-1">Valkey Hash</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-bold text-violet-400">{parseFloat(w.balance).toFixed(0)}</div>
                <div className="text-slate-500 text-xs">VC</div>
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Transfer form */}
      {wallets.length > 0 && (
        <div className="bg-slate-800 rounded-xl p-5 space-y-4">
          <h3 className="text-white font-semibold">Transfer Funds</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">From</label>
              <select value={from} onChange={(e) => setFrom(e.target.value)} className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
                {wallets.map((w) => <option key={w.userId} value={w.userId}>{w.userId}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">To</label>
              <select value={to} onChange={(e) => setTo(e.target.value)} className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
                {wallets.map((w) => <option key={w.userId} value={w.userId}>{w.userId}</option>)}
              </select>
            </div>
            <div>
              <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Amount (VC)</label>
              <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} min="1" className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none" />
            </div>
            <div>
              <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Description</label>
              <input value={desc} onChange={(e) => setDesc(e.target.value)} className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none" />
            </div>
          </div>
          <button onClick={transfer} disabled={loading || from === to} className="bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white px-6 py-2 rounded-lg font-medium">
            Transfer
          </button>
        </div>
      )}

      {/* Transaction history */}
      {walletData && (
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700 flex justify-between items-center">
            <h3 className="text-white font-semibold capitalize">
              {walletData.userId}'s Transactions
              <span className="ml-2 text-violet-400 font-bold">{walletData.balance.toFixed(0)} VC</span>
            </h3>
            <span className="text-slate-500 text-xs font-mono">LRANGE wallet:tx:{walletData.userId} 0 19</span>
          </div>
          <div className="divide-y divide-slate-700 max-h-64 overflow-y-auto">
            {walletData.transactions?.length === 0 && (
              <div className="px-4 py-4 text-slate-500 text-sm">No transactions yet</div>
            )}
            {walletData.transactions?.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div className="flex items-center gap-3">
                  <span className={`px-2 py-0.5 rounded text-xs font-medium ${tx.type === 'CREDIT' ? 'bg-emerald-900 text-emerald-300' : 'bg-red-900 text-red-300'}`}>
                    {tx.type}
                  </span>
                  <span className="text-slate-300">{tx.description}</span>
                  {tx.counterparty && <span className="text-slate-500 text-xs">↔ {tx.counterparty}</span>}
                </div>
                <div className="text-right">
                  <div className={`font-bold ${tx.type === 'CREDIT' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {tx.type === 'CREDIT' ? '+' : '-'}{tx.amount} VC
                  </div>
                  <div className="text-slate-500 text-xs">{new Date(tx.ts).toLocaleTimeString()}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lua script info */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-2">Atomic Transfer via Lua</h3>
        <div className="font-mono text-xs text-slate-400 bg-slate-900 p-3 rounded-lg space-y-1">
          <div><span className="text-violet-400">local</span> fromBal = <span className="text-blue-400">HGET</span>(wallet:{from})</div>
          <div><span className="text-violet-400">if</span> fromBal &lt; amount <span className="text-violet-400">then return</span> INSUFFICIENT_FUNDS <span className="text-violet-400">end</span></div>
          <div><span className="text-blue-400">HSET</span>(wallet:{from}, balance, fromBal - amount)</div>
          <div><span className="text-blue-400">HSET</span>(wallet:{to}, balance, toBal + amount)</div>
          <div className="text-slate-500 mt-1">— executed atomically, no race conditions</div>
        </div>
      </div>
    </div>
  );
}
