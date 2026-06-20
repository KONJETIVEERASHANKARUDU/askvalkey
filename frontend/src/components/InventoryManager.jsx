import { useState, useEffect } from 'react';

export default function InventoryManager() {
  const [products, setProducts] = useState([]);
  const [seeded, setSeeded] = useState(false);
  const [log, setLog] = useState([]);
  const [reserveQty, setReserveQty] = useState({});
  const [loading, setLoading] = useState('');

  const addLog = (cmd, result, ok = true) => setLog(l => [{ cmd, result, ok, ts: Date.now() }, ...l.slice(0, 14)]);

  async function load() {
    const res = await fetch('/api/inventory/all').then(r => r.json());
    setProducts(res.products || []);
    if (res.products?.length > 0) setSeeded(true);
  }

  useEffect(() => { load(); }, []);

  async function seed() {
    setLoading('seed');
    await fetch('/api/inventory/seed', { method: 'POST' });
    setLoading('');
    setSeeded(true);
    addLog('HSET inv:sku001 name "Valkey T-Shirt" price 29.99 stock 50 …', '5 products seeded');
    load();
  }

  async function reserve(sku, qty) {
    setLoading(sku);
    const res = await fetch('/api/inventory/reserve', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku, qty }),
    }).then(r => r.json());
    setLoading('');
    if (res.ok) {
      addLog(`LUA: HGET inv:${sku} stock → HINCRBY inv:${sku} stock -${qty}`, `Reserved ${qty} | remaining: ${res.remaining}`, true);
    } else {
      addLog(`LUA: HGET inv:${sku} stock → INSUFFICIENT`, `${res.error} (stock=${res.remaining})`, false);
    }
    load();
  }

  async function restock(sku, qty = 10) {
    const res = await fetch('/api/inventory/restock', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sku, qty }),
    }).then(r => r.json());
    addLog(`HINCRBY inv:${sku} stock ${qty}`, `New stock: ${res.newStock}`);
    load();
  }

  const stockColor = (stock) => {
    if (stock <= 0) return 'text-red-400';
    if (stock <= 5) return 'text-orange-400';
    if (stock <= 15) return 'text-yellow-400';
    return 'text-emerald-400';
  };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📦 Inventory Manager</h2>
        <p className="text-slate-400 text-xs">Lua HINCRBY · HGET · HSET — Atomic stock reservation</p>
      </div>

      {!seeded && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <p className="text-slate-400 text-sm mb-3">No products seeded yet</p>
          <button onClick={seed} disabled={loading === 'seed'}
            className="bg-violet-700 hover:bg-violet-600 text-white px-6 py-2 rounded-lg font-medium text-sm">
            🌱 Seed Products
          </button>
        </div>
      )}

      {products.map(p => (
        <div key={p.id} className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <div className="text-white font-medium">{p.name}</div>
              <div className="text-slate-500 text-xs font-mono">{p.id} · ${p.price}</div>
            </div>
            <div className="text-right">
              <div className={`text-xl font-bold ${stockColor(p.stock)}`}>{p.stock}</div>
              <div className="text-slate-500 text-xs">in stock</div>
            </div>
          </div>

          {/* Stock bar */}
          <div className="h-2 bg-slate-700 rounded-full mb-3">
            <div className={`h-2 rounded-full transition-all ${p.stock <= 0 ? 'bg-red-500' : p.stock <= 5 ? 'bg-orange-500' : p.stock <= 15 ? 'bg-yellow-500' : 'bg-emerald-500'}`}
              style={{ width: `${Math.min(100, (p.stock / 50) * 100)}%` }} />
          </div>

          <div className="flex gap-3 text-xs text-slate-400 mb-3">
            <span>Reserved: <span className="text-yellow-400 font-bold">{p.reserved}</span></span>
            <span>Sold: <span className="text-violet-400 font-bold">{p.sold}</span></span>
          </div>

          <div className="flex gap-2 items-center">
            <input type="number" min="1" max="20" value={reserveQty[p.id] || 1}
              onChange={e => setReserveQty(q => ({ ...q, [p.id]: parseInt(e.target.value) || 1 }))}
              className="w-16 bg-slate-700 border border-slate-600 text-white rounded px-2 py-1 text-sm" />
            <button onClick={() => reserve(p.id, reserveQty[p.id] || 1)}
              disabled={loading === p.id || p.stock <= 0}
              className="bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition-colors">
              {loading === p.id ? '…' : '🔒 Reserve (Lua)'}
            </button>
            <button onClick={() => restock(p.id, 10)}
              className="bg-emerald-800 hover:bg-emerald-700 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition-colors">
              +10 Restock
            </button>
          </div>
        </div>
      ))}

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Valkey Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Reserve stock to see Lua commands…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300 truncate">{l.cmd}</div>
            <div className={`font-mono text-xs pl-2 ${l.ok ? 'text-emerald-400' : 'text-red-400'}`}>→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
