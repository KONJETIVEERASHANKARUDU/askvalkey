import { useState, useEffect } from 'react';

const SET_LABELS = { 'card:set:a': 'Set A', 'card:set:b': 'Set B', 'card:set:c': 'Set C', 'card:set:d': 'Set D (integers)' };
const COLORS = ['bg-violet-900/40 border-violet-700/50', 'bg-blue-900/40 border-blue-700/50', 'bg-emerald-900/40 border-emerald-700/50', 'bg-orange-900/40 border-orange-700/50'];

export default function SetCardinality() {
  const [sets, setSets] = useState([]);
  const [selectedSets, setSelectedSets] = useState(['card:set:a', 'card:set:b']);
  const [interLimit, setInterLimit] = useState('0');
  const [interResult, setInterResult] = useState(null);
  const [sscanKey, setSscanKey] = useState('card:set:d');
  const [sscanCursor, setSscanCursor] = useState(0);
  const [sscanMatch, setSscanMatch] = useState('*');
  const [sscanCount, setSscanCount] = useState('5');
  const [sscanResult, setSscanResult] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/set-cardinality/seed', { method: 'POST' });
    loadSets();
  }

  async function loadSets() {
    const r = await fetch('/api/set-cardinality/members').then(r => r.json());
    setSets(r.sets || []);
  }

  function toggleSet(k) {
    setSelectedSets(prev => prev.includes(k) ? prev.filter(x => x !== k) : [...prev, k]);
  }

  async function sintercard() {
    const r = await fetch('/api/set-cardinality/sintercard', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keys: selectedSets, limit: Number(interLimit) }),
    }).then(r => r.json());
    setInterResult(r);
    setLog(l => [{ cmd: r.command, res: `count=${r.count}, members=[${(r.members || []).join(',')}]`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function sscan(cursor = 0) {
    const r = await fetch(`/api/set-cardinality/sscan?key=${sscanKey}&cursor=${cursor}&match=${sscanMatch}&count=${sscanCount}`).then(r => r.json());
    setSscanCursor(Number(r.cursor));
    setSscanResult(r);
    setLog(l => [{ cmd: r.command, res: `cursor=${r.cursor} members=[${r.members?.join(',')}]`, ts: Date.now() }, ...l.slice(0, 7)]);
  }

  useEffect(() => { seed(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🃏 Set Cardinality</h2>
        <p className="text-slate-400 text-xs">SINTERCARD · SCARD · SSCAN · SMEMBERS — Intersection counting and cursor scanning</p>
      </div>

      {/* Set display */}
      <div className="grid grid-cols-4 gap-2">
        {sets.map((s, i) => (
          <div key={s.key} onClick={() => toggleSet(s.key)}
            className={`rounded-xl border p-3 cursor-pointer transition-all ${COLORS[i]} ${selectedSets.includes(s.key) ? 'ring-2 ring-white/30' : 'opacity-60'}`}>
            <div className="text-sm font-semibold mb-1">{SET_LABELS[s.key] || s.key}</div>
            <div className="text-2xl font-bold text-white mb-1">{s.card}</div>
            <div className="flex flex-wrap gap-0.5">
              {(s.members || []).map(m => (
                <span key={m} className="bg-slate-900/60 text-xs px-1 py-0.5 rounded font-mono">{m}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="text-slate-500 text-xs">Click sets to select them for SINTERCARD.</div>

      <div className="grid grid-cols-2 gap-4">
        {/* SINTERCARD */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">SINTERCARD</div>
          <div className="text-slate-400 text-xs mb-3">Count (and optionally cap) intersection size — without materializing full result</div>
          <div className="flex gap-2 items-center mb-3">
            <div>
              <div className="text-slate-500 text-xs mb-0.5">LIMIT (0=no limit)</div>
              <input value={interLimit} onChange={e => setInterLimit(e.target.value)} type="number"
                className="w-24 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            </div>
            <button onClick={sintercard} disabled={selectedSets.length < 2}
              className="bg-violet-700 hover:bg-violet-600 disabled:opacity-40 text-white text-xs px-4 py-1.5 rounded-lg self-end">
              SINTERCARD
            </button>
          </div>
          {interResult && (
            <div className="bg-slate-900 rounded p-3">
              <div className="text-emerald-300 font-bold text-2xl mb-1">{interResult.count}</div>
              <div className="text-slate-400 text-xs">members in intersection: {(interResult.members || []).join(', ') || 'none'}</div>
            </div>
          )}
        </div>

        {/* SSCAN */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">SSCAN</div>
          <div className="text-slate-400 text-xs mb-3">Cursor-based iteration (non-blocking, production-safe)</div>
          <div className="grid grid-cols-3 gap-1.5 mb-2">
            <div>
              <div className="text-slate-500 text-xs mb-0.5">key</div>
              <select value={sscanKey} onChange={e => setSscanKey(e.target.value)}
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-1 py-1.5 text-xs">
                {Object.keys(SET_LABELS).map(k => <option key={k}>{k}</option>)}
              </select>
            </div>
            <div>
              <div className="text-slate-500 text-xs mb-0.5">MATCH</div>
              <input value={sscanMatch} onChange={e => setSscanMatch(e.target.value)}
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            </div>
            <div>
              <div className="text-slate-500 text-xs mb-0.5">COUNT</div>
              <input value={sscanCount} onChange={e => setSscanCount(e.target.value)} type="number"
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            </div>
          </div>
          <div className="flex gap-2 mb-2">
            <button onClick={() => sscan(0)} className="flex-1 bg-violet-700 hover:bg-violet-600 text-white text-xs py-1.5 rounded-lg">Start (cursor=0)</button>
            {sscanResult && !sscanResult.done && (
              <button onClick={() => sscan(sscanCursor)} className="flex-1 bg-blue-700 hover:bg-blue-600 text-white text-xs py-1.5 rounded-lg">Next ({sscanCursor})</button>
            )}
          </div>
          {sscanResult && (
            <div className="bg-slate-900 rounded p-2">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-400">cursor: <b className="text-violet-300">{sscanResult.cursor}</b></span>
                {sscanResult.done && <span className="text-emerald-300 font-bold">✓ Complete</span>}
              </div>
              <div className="flex flex-wrap gap-1">
                {(sscanResult.members || []).map(m => (
                  <span key={m} className="bg-slate-700 text-slate-300 font-mono text-xs px-2 py-0.5 rounded">{m}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
