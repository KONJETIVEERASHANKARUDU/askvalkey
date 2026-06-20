import { useState, useEffect } from 'react';

const USERS = ['guest', 'alice', 'bob', 'charlie'];

export default function ShoppingCart() {
  const [userId, setUserId] = useState('alice');
  const [cart, setCart] = useState({ items: [], total: 0, ttl: -1 });
  const [catalog, setCatalog] = useState({});
  const [log, setLog] = useState([]);

  const addLog = msg => setLog(l => [{ msg, ts: Date.now() }, ...l.slice(0, 9)]);

  async function loadCatalog() {
    const res = await fetch('/api/cart/catalog').then(r => r.json());
    setCatalog(res.catalog || {});
  }

  async function loadCart() {
    const res = await fetch(`/api/cart/${userId}`).then(r => r.json());
    setCart(res);
  }

  useEffect(() => { loadCatalog(); }, []);
  useEffect(() => { loadCart(); }, [userId]);

  async function addItem(productId) {
    await fetch('/api/cart/add', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, productId, qty: 1 }) });
    addLog(`HSET cart:${userId} ${productId} qty+1 | EXPIRE cart:${userId} 3600`);
    loadCart();
  }

  async function changeQty(productId, delta) {
    const res = await fetch('/api/cart/update', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ userId, productId, delta }) }).then(r => r.json());
    addLog(`HINCRBY cart:${userId} ${productId} ${delta} → qty=${res.qty ?? 'removed'}`);
    loadCart();
  }

  async function clearCart() {
    await fetch(`/api/cart/clear/${userId}`, { method: 'DELETE' });
    addLog(`DEL cart:${userId}`);
    loadCart();
  }

  const ttlPct = cart.ttl > 0 ? Math.min(100, (cart.ttl / 3600) * 100) : 0;

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🛒 Shopping Cart</h2>
        <p className="text-slate-400 text-xs">HSET · HGETALL · HINCRBY · HDEL · EXPIRE — Hash with TTL</p>
      </div>

      {/* User selector */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Customer</div>
        <div className="flex gap-2">
          {USERS.map(u => (
            <button key={u} onClick={() => setUserId(u)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${userId === u ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {u}
            </button>
          ))}
        </div>
        {cart.ttl > 0 && (
          <div className="mt-3">
            <div className="flex justify-between text-xs text-slate-400 mb-1">
              <span>Cart expires (abandonment TTL)</span>
              <span>{cart.ttl}s</span>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full">
              <div className="h-1.5 bg-orange-500 rounded-full transition-all" style={{ width: `${ttlPct}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Catalog */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Catalog</div>
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(catalog).map(([id, item]) => (
            <div key={id} className="bg-slate-900 rounded-lg p-3 flex flex-col gap-1">
              <div className="text-slate-200 text-sm font-medium">{item.name}</div>
              <div className="text-emerald-400 text-sm font-bold">${item.price}</div>
              <button onClick={() => addItem(id)}
                className="mt-1 bg-violet-700 hover:bg-violet-600 text-white text-xs px-2 py-1 rounded-lg font-medium transition-colors">
                Add to Cart
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Cart */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Cart — {userId}</div>
          {cart.items?.length > 0 && (
            <button onClick={clearCart} className="text-red-400 text-xs hover:text-red-300">🗑 Clear</button>
          )}
        </div>
        {(!cart.items || cart.items.length === 0) && (
          <p className="text-slate-500 text-sm">Cart is empty</p>
        )}
        {cart.items?.map(item => (
          <div key={item.productId} className="flex justify-between items-center py-2 border-b border-slate-700">
            <div>
              <div className="text-slate-200 text-sm">{item.name}</div>
              <div className="text-slate-500 text-xs">${item.price} ea</div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => changeQty(item.productId, -1)} className="text-slate-400 hover:text-red-400 w-6 h-6 text-center">−</button>
              <span className="text-white font-bold text-sm w-5 text-center">{item.qty}</span>
              <button onClick={() => changeQty(item.productId, 1)} className="text-slate-400 hover:text-emerald-400 w-6 h-6 text-center">+</button>
              <span className="text-emerald-300 text-sm w-16 text-right font-medium">${item.subtotal?.toFixed(2)}</span>
            </div>
          </div>
        ))}
        {cart.total > 0 && (
          <div className="flex justify-between mt-3 pt-2 border-t border-slate-600">
            <span className="text-slate-300 font-semibold">Total</span>
            <span className="text-emerald-400 font-bold text-lg">${cart.total}</span>
          </div>
        )}
      </div>

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Valkey Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Add items to see commands…</p>}
        {log.map((l, i) => <div key={i} className="font-mono text-xs text-emerald-300 mb-1">{l.msg}</div>)}
      </div>
    </div>
  );
}
