import { useState } from 'react';

export default function BitfieldRo() {
  const [seeded, setSeeded] = useState(false);
  const [bfResult, setBfResult] = useState(null);
  const [bfroResult, setBfroResult] = useState(null);
  const [compareResult, setCompareResult] = useState(null);
  const [overflowResult, setOverflowResult] = useState(null);
  const [loading, setLoading] = useState('');
  const [overflow, setOverflow] = useState('WRAP');
  const [incr, setIncr] = useState(250);

  const seed = async () => {
    setLoading('seed');
    const r = await fetch('/api/bitfield-ro/seed', { method: 'POST' });
    const d = await r.json();
    setSeeded(d.ok);
    setLoading('');
  };

  const readBF = async () => {
    setLoading('bf');
    const r = await fetch('/api/bitfield-ro/bitfield', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'bf:demo' }),
    });
    setBfResult(await r.json());
    setLoading('');
  };

  const readBFRO = async () => {
    setLoading('bfro');
    const r = await fetch('/api/bitfield-ro/bitfield-ro', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'bf:demo' }),
    });
    setBfroResult(await r.json());
    setLoading('');
  };

  const compare = async () => {
    setLoading('cmp');
    const r = await fetch('/api/bitfield-ro/compare');
    setCompareResult(await r.json());
    setLoading('');
  };

  const testOverflow = async () => {
    setLoading('ov');
    const r = await fetch('/api/bitfield-ro/overflow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ overflow, incr: Number(incr) }),
    });
    setOverflowResult(await r.json());
    setLoading('');
  };

  const OVERFLOW_NOTES = {
    WRAP: 'Wraps around (0→255→0). Default Redis/Valkey behavior.',
    SAT: 'Saturates at max/min (0→255 stays 255). Good for rate limiting.',
    FAIL: 'Returns null if overflow would occur. Explicit failure detection.',
  };

  const FieldCard = ({ field }) => (
    <div className="bg-slate-700 rounded-lg p-4 text-center">
      <p className="text-xs text-slate-400 uppercase tracking-wide">{field.name}</p>
      <p className="text-3xl font-bold text-indigo-300 mt-1">{field.value}</p>
      <p className="text-xs text-slate-500 mt-1">{field.type} @ {field.offset}</p>
    </div>
  );

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-indigo-400">🔢 BITFIELD / BITFIELD_RO</h2>
        <span className="text-xs text-slate-400">BITFIELD · BITFIELD_RO · OVERFLOW WRAP/SAT/FAIL</span>
      </div>

      {/* Seed */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-2">
        <div className="flex gap-3 items-center flex-wrap">
          <button onClick={seed} disabled={loading==='seed'} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-semibold text-sm">
            {loading==='seed' ? 'Seeding…' : '🌱 Seed bf:demo'}
          </button>
          {seeded && <span className="text-indigo-300 text-sm">✓ u8=age(25), u16=score(1000), u4=level(5)</span>}
        </div>
        <p className="text-xs text-slate-500">Packs 3 integer fields into a single bitfield key</p>
      </div>

      {/* BITFIELD vs BITFIELD_RO */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-blue-300">BITFIELD (read/write)</h3>
            <span className="text-xs bg-blue-900/50 text-blue-300 px-2 py-0.5 rounded">GET+SET+INCRBY</span>
          </div>
          <button onClick={readBF} disabled={loading==='bf'} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold text-sm">
            {loading==='bf' ? '…' : 'BITFIELD GET'}
          </button>
          {bfResult?.fields && (
            <div className="grid grid-cols-3 gap-2">
              {bfResult.fields.map(f => <FieldCard key={f.name} field={f} />)}
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-green-300">BITFIELD_RO (read-only)</h3>
            <span className="text-xs bg-green-900/50 text-green-300 px-2 py-0.5 rounded">GET only</span>
          </div>
          <button onClick={readBFRO} disabled={loading==='bfro'} className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-semibold text-sm">
            {loading==='bfro' ? '…' : 'BITFIELD_RO GET'}
          </button>
          {bfroResult?.fields && (
            <div className="grid grid-cols-3 gap-2">
              {bfroResult.fields.map(f => <FieldCard key={f.name} field={f} />)}
            </div>
          )}
          <p className="text-xs text-slate-500">Safe for replicas — never modifies key</p>
        </div>
      </div>

      {/* Compare */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-yellow-300">Side-by-side Comparison</h3>
        <button onClick={compare} disabled={loading==='cmp'} className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg font-semibold text-sm">
          {loading==='cmp' ? '…' : 'Compare BITFIELD vs BITFIELD_RO'}
        </button>
        {compareResult && (
          <div className="grid grid-cols-2 gap-4">
            {[compareResult.bitfield, compareResult.bitfield_ro].map((r, i) => (
              <div key={i} className="bg-slate-700 rounded-lg p-3">
                <p className="font-semibold text-sm mb-2">{i === 0 ? 'BITFIELD' : 'BITFIELD_RO'}</p>
                <p className="text-xs text-slate-400">age: <span className="text-slate-200">{r.age}</span></p>
                <p className="text-xs text-slate-400">score: <span className="text-slate-200">{r.score}</span></p>
                <p className="text-xs mt-1">
                  <span className={r.writable ? 'text-orange-400' : 'text-green-400'}>
                    {r.writable ? '⚠ Can write' : '✓ Read-only safe'}
                  </span>
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OVERFLOW */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-red-300">OVERFLOW Behavior (INCRBY u8 by {incr})</h3>
        <div className="flex gap-4 items-end flex-wrap">
          <div>
            <label className="text-xs text-slate-400">Overflow mode</label>
            <div className="flex gap-2 mt-1">
              {['WRAP','SAT','FAIL'].map(m => (
                <button key={m} onClick={() => setOverflow(m)}
                  className={`px-3 py-1 rounded text-sm font-semibold ${overflow===m ? 'bg-red-600' : 'bg-slate-700 hover:bg-slate-600'}`}>
                  {m}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs text-slate-400">Increment</label>
            <input type="number" value={incr} onChange={e=>setIncr(e.target.value)} className="w-24 mt-1 bg-slate-700 rounded px-2 py-1 text-sm block"/>
          </div>
          <button onClick={testOverflow} disabled={loading==='ov'} className="px-4 py-2 bg-red-700 hover:bg-red-600 rounded-lg font-semibold text-sm">
            {loading==='ov' ? '…' : 'Test Overflow'}
          </button>
        </div>

        <p className="text-xs text-slate-400 italic">{OVERFLOW_NOTES[overflow]}</p>

        {overflowResult && (
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-slate-700 rounded-lg p-3 text-center">
              <p className="text-xs text-slate-400">Starting value</p>
              <p className="text-2xl font-bold text-slate-200">10</p>
            </div>
            <div className="bg-slate-700 rounded-lg p-3 text-center">
              <p className="text-xs text-slate-400">+ {incr} ({overflow})</p>
              <p className="text-2xl font-bold text-yellow-300">{overflowResult.result}</p>
            </div>
            <div className="bg-slate-700 rounded-lg p-3 text-center">
              <p className="text-xs text-slate-400">Final value</p>
              <p className="text-2xl font-bold text-red-300">{overflowResult.current ?? 'null'}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
