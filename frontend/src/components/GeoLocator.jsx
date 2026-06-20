import { useState, useEffect } from 'react';

const LOCATIONS = [
  { name: 'Amazon HYD13', lat: 17.4399, lon: 78.3489 },
  { name: 'Hitech City', lat: 17.4435, lon: 78.3772 },
  { name: 'Gachibowli', lat: 17.4401, lon: 78.3489 },
  { name: 'Banjara Hills', lat: 17.4156, lon: 78.4472 },
  { name: 'Jubilee Hills', lat: 17.4310, lon: 78.4074 },
  { name: 'Madhapur', lat: 17.4483, lon: 78.3915 },
];

const TYPE_COLORS = { office: 'bg-blue-500', hub: 'bg-violet-500', delivery: 'bg-amber-500' };

export default function GeoLocator() {
  const [places, setPlaces] = useState([]);
  const [nearby, setNearby] = useState([]);
  const [dist, setDist] = useState(null);
  const [center, setCenter] = useState({ lat: 17.4435, lon: 78.3772 });
  const [radius, setRadius] = useState(5);
  const [fromLoc, setFromLoc] = useState('Amazon HYD13');
  const [toLoc, setToLoc] = useState('Banjara Hills');
  const [seeded, setSeeded] = useState(false);
  const [loading, setLoading] = useState(false);

  const seed = async () => {
    setLoading(true);
    await fetch('/api/geo/seed', { method: 'POST' }).catch(() => {});
    setSeeded(true);
    await loadAll();
    setLoading(false);
  };

  const loadAll = async () => {
    const r = await fetch('/api/geo/all').catch(() => null);
    if (r?.ok) { const d = await r.json(); setPlaces(d); setSeeded(d.length > 0); }
  };

  const searchNearby = async () => {
    setLoading(true);
    const r = await fetch(`/api/geo/nearby?lat=${center.lat}&lon=${center.lon}&radius=${radius}&unit=km`).catch(() => null);
    if (r?.ok) { const d = await r.json(); setNearby(d.results || []); }
    setLoading(false);
  };

  const calcDist = async () => {
    const r = await fetch(`/api/geo/distance?from=${encodeURIComponent(fromLoc)}&to=${encodeURIComponent(toLoc)}&unit=km`).catch(() => null);
    if (r?.ok) setDist(await r.json());
  };

  useEffect(() => { loadAll(); }, []);

  // Simple SVG map
  const mapBounds = { minLat: 17.33, maxLat: 17.51, minLon: 78.33, maxLon: 78.56 };
  const toSvg = (lat, lon) => ({
    x: ((lon - mapBounds.minLon) / (mapBounds.maxLon - mapBounds.minLon)) * 460 + 20,
    y: ((mapBounds.maxLat - lat) / (mapBounds.maxLat - mapBounds.minLat)) * 260 + 20,
  });
  const centerSvg = toSvg(center.lat, center.lon);
  const radiusPx = (radius / ((mapBounds.maxLon - mapBounds.minLon) * 111)) * 460;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Geo Locator — Hyderabad</h2>
        <p className="text-slate-400 text-sm">Valkey Geo — <code className="text-emerald-400">GEOADD</code> / <code className="text-emerald-400">GEORADIUS</code> / <code className="text-emerald-400">GEODIST</code></p>
      </div>

      {!seeded && (
        <div className="bg-slate-800 rounded-xl p-5 text-center">
          <p className="text-slate-400 mb-3">Load 10 Hyderabad locations into Valkey's geo index.</p>
          <button onClick={seed} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-5 py-2 rounded-lg font-medium">
            GEOADD 10 Locations
          </button>
        </div>
      )}

      {seeded && (
        <>
          {/* SVG Map */}
          <div className="bg-slate-800 rounded-xl p-4">
            <h3 className="text-slate-300 font-semibold mb-3">Hyderabad Tech Corridor</h3>
            <div className="overflow-x-auto">
              <svg width="500" height="300" className="bg-slate-900 rounded-lg">
                {/* Radius circle */}
                <circle cx={centerSvg.x} cy={centerSvg.y} r={radiusPx} fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeDasharray="4 4" opacity="0.5" />
                <circle cx={centerSvg.x} cy={centerSvg.y} r={3} fill="#3b82f6" />

                {/* Nearby highlight */}
                {nearby.map((n) => {
                  const lc = LOCATIONS.find((l) => l.name === n.name);
                  if (!lc) return null;
                  const pos = toSvg(lc.lat, lc.lon);
                  return <line key={n.name} x1={centerSvg.x} y1={centerSvg.y} x2={pos.x} y2={pos.y} stroke="#3b82f680" strokeWidth="1" />;
                })}

                {/* Locations */}
                {places.map((p) => {
                  const pos = toSvg(parseFloat(p.lat), parseFloat(p.lon));
                  const isNear = nearby.some((n) => n.name === p.name);
                  return (
                    <g key={p.name}>
                      <circle cx={pos.x} cy={pos.y} r={isNear ? 8 : 5}
                        fill={isNear ? '#10b981' : p.type === 'office' ? '#3b82f6' : p.type === 'hub' ? '#8b5cf6' : '#f59e0b'}
                        stroke="#1e293b" strokeWidth="1.5" />
                      <text x={pos.x + 9} y={pos.y + 4} fill="#e2e8f0" fontSize="9">{p.name}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <div className="flex gap-4 mt-2 text-xs text-slate-500">
              <span><span className="inline-block w-2 h-2 rounded-full bg-blue-500 mr-1"></span>Office</span>
              <span><span className="inline-block w-2 h-2 rounded-full bg-violet-500 mr-1"></span>Hub</span>
              <span><span className="inline-block w-2 h-2 rounded-full bg-amber-500 mr-1"></span>Delivery</span>
              <span><span className="inline-block w-2 h-2 rounded-full bg-emerald-500 mr-1"></span>Within radius</span>
            </div>
          </div>

          {/* GEORADIUS search */}
          <div className="bg-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="text-slate-300 font-semibold">GEORADIUS Search</h3>
            <div className="flex gap-2 flex-wrap items-end">
              <div>
                <label className="text-slate-400 text-xs block mb-1">Center from</label>
                <select value={fromLoc} onChange={(e) => { const l = LOCATIONS.find((lc) => lc.name === e.target.value); if (l) setCenter({ lat: l.lat, lon: l.lon }); setFromLoc(e.target.value); }} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
                  {LOCATIONS.map((l) => <option key={l.name}>{l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-slate-400 text-xs block mb-1">Radius: {radius} km</label>
                <input type="range" min="1" max="20" value={radius} onChange={(e) => setRadius(parseInt(e.target.value))} className="w-28 accent-blue-500" />
              </div>
              <button onClick={searchNearby} disabled={loading} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium">
                Search Nearby
              </button>
            </div>
            {nearby.length > 0 && (
              <div className="space-y-1">
                {nearby.map((n) => (
                  <div key={n.name} className="flex justify-between text-sm bg-slate-900 px-3 py-2 rounded">
                    <span className="text-white">{n.name}</span>
                    <span className="text-emerald-400 font-mono">{n.distance} km</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* GEODIST */}
          <div className="bg-slate-800 rounded-xl p-4 space-y-3">
            <h3 className="text-slate-300 font-semibold">GEODIST — Point to Point</h3>
            <div className="flex gap-2 flex-wrap items-end">
              <select value={fromLoc} onChange={(e) => setFromLoc(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
                {places.map((p) => <option key={p.name}>{p.name}</option>)}
              </select>
              <span className="text-slate-400 py-2">→</span>
              <select value={toLoc} onChange={(e) => setToLoc(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
                {places.map((p) => <option key={p.name}>{p.name}</option>)}
              </select>
              <button onClick={calcDist} className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
                GEODIST
              </button>
            </div>
            {dist && (
              <div className="bg-slate-900 rounded-lg px-4 py-3 font-mono text-sm">
                <span className="text-slate-400">GEODIST geo:locations "{dist.from}" "{dist.to}" km → </span>
                <span className="text-emerald-400 font-bold">{dist.distance} km</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
