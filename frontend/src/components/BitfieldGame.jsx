import { useState, useEffect } from 'react';

const PLAYERS = ['player1', 'player2', 'player3'];
const FIELDS = ['level', 'health', 'score', 'gold'];
const FIELD_CONFIG = {
  level:  { bits: 'u8',  max: 255,   icon: '⭐', color: 'text-yellow-400' },
  health: { bits: 'u8',  max: 255,   icon: '❤️',  color: 'text-red-400' },
  score:  { bits: 'u16', max: 65535, icon: '🏆', color: 'text-violet-400' },
  gold:   { bits: 'u16', max: 65535, icon: '🪙', color: 'text-amber-400' },
};

export default function BitfieldGame() {
  const [players, setPlayers] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [selected, setSelected] = useState('player1');
  const [field, setField] = useState('score');
  const [incrBy, setIncrBy] = useState(100);
  const [log, setLog] = useState([]);
  const [loading, setLoading] = useState('');

  const addLog = (cmd, res) => setLog(l => [{ cmd, res, ts: Date.now() }, ...l.slice(0, 9)]);

  async function init() {
    setLoading('init');
    await fetch('/api/bitfield/init', { method: 'POST' });
    setLoading('');
    setInitialized(true);
    addLog('BITFIELD bf:player:player1 SET u8 #0 5 SET u8 #1 100 SET u16 #2 1500 SET u16 #3 250', 'OK');
    loadAll();
  }

  async function loadAll() {
    const res = await fetch('/api/bitfield/all').then(r => r.json());
    setPlayers(res.players || []);
    if (res.players?.length) setInitialized(true);
  }

  async function incr() {
    const res = await fetch('/api/bitfield/incrby', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: selected, field, by: incrBy }),
    }).then(r => r.json());
    addLog(`BITFIELD bf:player:${selected} OVERFLOW WRAP INCRBY ${FIELD_CONFIG[field].bits} #${FIELDS.indexOf(field)} ${incrBy}`, `→ ${res.newValue} ${res.newValue < (incrBy > 0 ? incrBy : 0) ? '(OVERFLOW WRAPPED!)' : ''}`);
    loadAll();
  }

  useEffect(() => { loadAll(); }, []);

  const player = players.find(p => p.name === selected) || { level: 0, health: 0, score: 0, gold: 0 };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🎮 BITFIELD Game Stats</h2>
        <p className="text-slate-400 text-xs">BITFIELD SET · GET · INCRBY · OVERFLOW WRAP — Packed multi-bit registers</p>
      </div>

      {!initialized && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <p className="text-slate-400 text-sm mb-3">Initialize demo game players</p>
          <button onClick={init} disabled={loading === 'init'}
            className="bg-violet-700 hover:bg-violet-600 text-white px-6 py-2 rounded-lg font-medium text-sm">
            🌱 Initialize Players
          </button>
        </div>
      )}

      {players.length > 0 && (
        <>
          {/* Player selector */}
          <div className="flex gap-2">
            {PLAYERS.map(p => (
              <button key={p} onClick={() => setSelected(p)}
                className={`flex-1 py-2 rounded-lg text-sm font-medium transition-colors ${selected === p ? 'bg-violet-600 text-white' : 'bg-slate-800 border border-slate-700 text-slate-300 hover:border-violet-600'}`}>
                {p}
              </button>
            ))}
          </div>

          {/* Player stats */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-3">
              bf:player:{selected} — packed bits
            </div>
            <div className="grid grid-cols-2 gap-3">
              {FIELDS.map(f => {
                const cfg = FIELD_CONFIG[f];
                const val = player[f] || 0;
                const pct = (val / cfg.max) * 100;
                return (
                  <div key={f} className="bg-slate-900 rounded-lg p-3">
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-slate-400 text-xs">{cfg.icon} {f} ({cfg.bits})</span>
                      <span className={`font-bold font-mono ${cfg.color}`}>{val}</span>
                    </div>
                    <div className="h-1.5 bg-slate-700 rounded-full">
                      <div className={`h-1.5 rounded-full ${cfg.color.replace('text-', 'bg-').replace('-400', '-500')}`}
                        style={{ width: `${pct}%` }} />
                    </div>
                    <div className="text-slate-600 text-xs mt-1">{cfg.bits} max: {cfg.max}</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* INCRBY control */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-2">BITFIELD INCRBY</div>
            <div className="flex gap-2 flex-wrap">
              <select value={field} onChange={e => setField(e.target.value)}
                className="bg-slate-700 text-slate-200 rounded px-2 py-1.5 text-sm border border-slate-600">
                {FIELDS.map(f => <option key={f} value={f}>{f} ({FIELD_CONFIG[f].bits})</option>)}
              </select>
              <input type="number" value={incrBy} onChange={e => setIncrBy(parseInt(e.target.value))}
                className="w-24 bg-slate-700 border border-slate-600 text-white rounded px-2 py-1.5 text-sm" />
              <button onClick={incr}
                className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
                INCRBY
              </button>
              <button onClick={() => { setIncrBy(-50); }} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-3 py-1.5 rounded-lg">-50</button>
            </div>
            <div className="mt-2 text-xs text-slate-500 font-mono">
              BITFIELD bf:player:{selected} OVERFLOW WRAP INCRBY {FIELD_CONFIG[field].bits} #{FIELDS.indexOf(field)} {incrBy}
            </div>
          </div>

          {/* All players */}
          <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-2">All Players</div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead><tr className="text-slate-500">
                  <th className="text-left py-1">Player</th>
                  {FIELDS.map(f => <th key={f} className="text-right py-1">{FIELD_CONFIG[f].icon}</th>)}
                </tr></thead>
                <tbody>
                  {players.map(p => (
                    <tr key={p.name} className={`border-t border-slate-700 ${p.name === selected ? 'bg-violet-900/20' : ''}`}>
                      <td className="text-slate-300 py-1.5 font-medium">{p.name}</td>
                      {FIELDS.map(f => <td key={f} className={`text-right font-mono font-bold ${FIELD_CONFIG[f].color}`}>{p[f]}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Initialize players to see BITFIELD commands…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1.5">
            <div className="font-mono text-xs text-violet-300 break-all">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">{l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
