import { useState } from 'react';

export default function GeoSearch() {
  const [seeded, setSeeded] = useState(false);
  const [searchResult, setSearchResult] = useState(null);
  const [storeResult, setStoreResult] = useState(null);
  const [hashResult, setHashResult] = useState(null);
  const [distResult, setDistResult] = useState(null);
  const [loading, setLoading] = useState('');
  const [from, setFrom] = useState('member');
  const [member, setMember] = useState('Hyderabad');
  const [shape, setShape] = useState('circle');
  const [radius, setRadius] = useState(500);
  const [unit, setUnit] = useState('km');
  const [order, setOrder] = useState('ASC');
  const [distFrom, setDistFrom] = useState('Hyderabad');
  const [distTo, setDistTo] = useState('Bangalore');

  const CITIES = ['Hyderabad','Mumbai','Kolkata','Chennai','Bangalore','Delhi','Pune','Ahmedabad','Thiruvananthapuram','Dharwad'];

  const seed = async () => {
    setLoading('seed');
    const r = await fetch('/api/geo/seed', { method: 'POST' });
    const d = await r.json();
    setSeeded(d.ok);
    setLoading('');
  };

  const search = async () => {
    setLoading('search');
    const r = await fetch('/api/geo/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, member, shape, radius: Number(radius), unit, order, withdist: true, withcoord: true }),
    });
    setSearchResult(await r.json());
    setLoading('');
  };

  const searchStore = async () => {
    setLoading('store');
    const r = await fetch('/api/geo/searchstore', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ member, radius: Number(radius), unit, order }),
    });
    setStoreResult(await r.json());
    setLoading('');
  };

  const getHashes = async () => {
    setLoading('hash');
    const r = await fetch('/api/geo/geohash', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ members: ['Hyderabad','Mumbai','Bangalore','Delhi','Chennai'] }),
    });
    setHashResult(await r.json());
    setLoading('');
  };

  const getDist = async () => {
    setLoading('dist');
    const r = await fetch(`/api/geo/dist?from=${distFrom}&to=${distTo}&unit=${unit}`);
    setDistResult(await r.json());
    setLoading('');
  };

  const parseSearchEntry = (entry) => {
    if (!Array.isArray(entry)) return { name: entry, dist: null, coord: null };
    if (entry.length === 3) return { name: entry[0], dist: entry[1], coord: entry[2] };
    if (entry.length === 2) return { name: entry[0], dist: entry[1], coord: null };
    return { name: entry[0], dist: null, coord: null };
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-emerald-400">🌍 GeoSearch</h2>
        <span className="text-xs text-slate-400">GEOSEARCH · GEOSEARCHSTORE · GEOHASH · GEODIST</span>
      </div>

      {/* Seed */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="flex items-center gap-3">
          <button onClick={seed} disabled={loading==='seed'} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 rounded-lg font-semibold text-sm">
            {loading==='seed' ? 'Seeding…' : '🌱 Seed 10 Indian Cities'}
          </button>
          {seeded && <span className="text-emerald-400 text-sm">✓ geo:cities ready</span>}
        </div>
      </div>

      {/* GEOSEARCH Controls */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-emerald-300">GEOSEARCH</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-slate-400">From</label>
            <select value={from} onChange={e=>setFrom(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm">
              <option value="member">FROMMEMBER</option>
              <option value="lonlat">FROMLONLAT</option>
            </select>
          </div>
          {from === 'member' && (
            <div>
              <label className="text-xs text-slate-400">Member</label>
              <select value={member} onChange={e=>setMember(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm">
                {CITIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="text-xs text-slate-400">Shape</label>
            <select value={shape} onChange={e=>setShape(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm">
              <option value="circle">BYRADIUS</option>
              <option value="box">BYBOX</option>
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-400">Radius (km)</label>
            <input type="number" value={radius} onChange={e=>setRadius(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm"/>
          </div>
          <div>
            <label className="text-xs text-slate-400">Order</label>
            <select value={order} onChange={e=>setOrder(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm">
              <option>ASC</option><option>DESC</option>
            </select>
          </div>
        </div>
        <div className="flex gap-3">
          <button onClick={search} disabled={loading==='search'} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold text-sm">
            {loading==='search' ? 'Searching…' : '🔍 GEOSEARCH'}
          </button>
          <button onClick={searchStore} disabled={loading==='store'} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 rounded-lg font-semibold text-sm">
            {loading==='store' ? 'Storing…' : '💾 GEOSEARCHSTORE'}
          </button>
        </div>

        {searchResult?.results && (
          <div className="mt-3">
            <p className="text-xs text-slate-400 mb-2 font-mono">{searchResult.args}</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {searchResult.results.map((entry, i) => {
                const p = parseSearchEntry(entry);
                return (
                  <div key={i} className="bg-slate-700 rounded-lg p-3 flex items-center gap-3">
                    <span className="text-2xl">📍</span>
                    <div>
                      <p className="font-semibold text-emerald-300">{p.name}</p>
                      {p.dist && <p className="text-xs text-slate-300">{parseFloat(p.dist).toFixed(1)} {unit}</p>}
                      {p.coord && <p className="text-xs text-slate-400">{parseFloat(p.coord[0]).toFixed(4)}, {parseFloat(p.coord[1]).toFixed(4)}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {storeResult?.ok && (
          <div className="bg-slate-700 rounded-lg p-3 mt-2">
            <p className="text-xs text-emerald-400">GEOSEARCHSTORE → {storeResult.dest}: {storeResult.stored} cities stored</p>
          </div>
        )}
      </div>

      {/* GEOHASH + GEODIST */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-yellow-300">GEOHASH</h3>
          <button onClick={getHashes} disabled={loading==='hash'} className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg font-semibold text-sm">
            {loading==='hash' ? '…' : 'Get Geohashes'}
          </button>
          {hashResult?.result && (
            <div className="space-y-1">
              {hashResult.result.map(r => (
                <div key={r.member} className="flex justify-between text-sm bg-slate-700 rounded px-3 py-1">
                  <span className="text-slate-300">{r.member}</span>
                  <span className="font-mono text-yellow-300">{r.hash}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-pink-300">GEODIST</h3>
          <div className="grid grid-cols-2 gap-2">
            <select value={distFrom} onChange={e=>setDistFrom(e.target.value)} className="bg-slate-700 rounded px-2 py-1 text-sm">
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <select value={distTo} onChange={e=>setDistTo(e.target.value)} className="bg-slate-700 rounded px-2 py-1 text-sm">
              {CITIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </div>
          <button onClick={getDist} disabled={loading==='dist'} className="px-4 py-2 bg-pink-600 hover:bg-pink-500 rounded-lg font-semibold text-sm">
            {loading==='dist' ? '…' : 'GEODIST'}
          </button>
          {distResult?.distance !== undefined && (
            <div className="bg-slate-700 rounded-lg p-3 text-center">
              <p className="text-3xl font-bold text-pink-300">{distResult.distance?.toFixed(1)} {unit}</p>
              <p className="text-xs text-slate-400">{distResult.from} → {distResult.to}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
