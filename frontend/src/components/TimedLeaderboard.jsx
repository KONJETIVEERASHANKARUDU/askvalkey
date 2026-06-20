import { useState, useEffect } from 'react';

const WINDOWS = ['hourly', 'daily', 'weekly', 'alltime'];
const WINDOW_LABELS = { hourly: '⏱ Hourly', daily: '📅 Daily', weekly: '📆 Weekly', alltime: '🏆 All-Time' };
const PLAYERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank', 'grace', 'hank'];

export default function TimedLeaderboard() {
  const [activeWindow, setActiveWindow] = useState('daily');
  const [boards, setBoards] = useState({});
  const [player, setPlayer] = useState('alice');
  const [playerScore, setPlayerScore] = useState(null);
  const [addPoints, setAddPoints] = useState(100);
  const [addPlayer, setAddPlayer] = useState('alice');
  const [loading, setLoading] = useState('');

  async function loadBoard(w) {
    const res = await fetch(`/api/timeleader/top/${w}?limit=8`).then(r => r.json());
    setBoards(b => ({ ...b, [w]: res }));
  }

  async function loadAllBoards() {
    await Promise.all(WINDOWS.map(loadBoard));
  }

  useEffect(() => { loadAllBoards(); }, []);

  async function simulate() {
    setLoading('sim');
    await fetch('/api/timeleader/simulate', { method: 'POST' });
    setLoading('');
    loadAllBoards();
  }

  async function addScore() {
    await fetch('/api/timeleader/score', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ player: addPlayer, points: addPoints, window: 'all' }),
    });
    loadAllBoards();
    if (addPlayer === player) loadPlayerScore();
  }

  async function loadPlayerScore() {
    const res = await fetch(`/api/timeleader/player/${player}`).then(r => r.json());
    setPlayerScore(res);
  }

  useEffect(() => { loadPlayerScore(); }, [player]);

  const board = boards[activeWindow] || {};
  const entries = board.board || [];

  const rankColor = (rank) => {
    if (rank === 1) return 'text-yellow-400';
    if (rank === 2) return 'text-slate-300';
    if (rank === 3) return 'text-orange-400';
    return 'text-slate-500';
  };
  const rankBg = (rank) => {
    if (rank === 1) return 'bg-yellow-900/20 border-yellow-700/40';
    if (rank === 2) return 'bg-slate-700/30 border-slate-600/40';
    if (rank === 3) return 'bg-orange-900/20 border-orange-700/40';
    return 'bg-slate-800 border-slate-700';
  };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🏅 Timed Leaderboard</h2>
        <p className="text-slate-400 text-xs">ZADD · ZINCRBY · ZREVRANGEBYSCORE · EXPIRE — Rolling windows with auto-reset</p>
      </div>

      {/* Simulate */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex gap-3 flex-wrap items-end">
          <div className="flex-1">
            <div className="text-slate-400 text-xs font-semibold uppercase mb-1">Add Score</div>
            <div className="flex gap-2">
              <select value={addPlayer} onChange={e => setAddPlayer(e.target.value)}
                className="bg-slate-700 text-slate-200 rounded px-2 py-1.5 text-sm border border-slate-600">
                {PLAYERS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <input type="number" value={addPoints} onChange={e => setAddPoints(parseInt(e.target.value)||0)} min="1" max="1000"
                className="w-20 bg-slate-700 border border-slate-600 text-white rounded px-2 py-1.5 text-sm" />
              <button onClick={addScore}
                className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium">
                + Score
              </button>
            </div>
          </div>
          <button onClick={simulate} disabled={loading === 'sim'}
            className="bg-emerald-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            {loading === 'sim' ? '…' : '🎲 Simulate All'}
          </button>
          <button onClick={loadAllBoards}
            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-3 py-1.5 rounded-lg">↺</button>
        </div>
      </div>

      {/* Window tabs */}
      <div className="flex gap-1 bg-slate-800 rounded-xl border border-slate-700 p-1">
        {WINDOWS.map(w => (
          <button key={w} onClick={() => setActiveWindow(w)}
            className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors ${activeWindow === w ? 'bg-slate-700 text-white' : 'text-slate-500 hover:text-slate-300'}`}>
            {WINDOW_LABELS[w]}
          </button>
        ))}
      </div>

      {/* Board */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="text-slate-300 text-sm font-semibold">{WINDOW_LABELS[activeWindow]} Rankings</div>
          {board.resetIn > 0 && (
            <div className="text-xs text-slate-500 font-mono">Resets in {Math.floor(board.resetIn/3600)}h {Math.floor((board.resetIn%3600)/60)}m</div>
          )}
        </div>
        {entries.length === 0 ? (
          <p className="text-slate-500 text-sm text-center py-4">No data — click Simulate!</p>
        ) : (
          <div className="flex flex-col gap-2">
            {entries.map(e => (
              <div key={e.player} className={`flex items-center gap-3 p-2 rounded-lg border ${rankBg(e.rank)}`}>
                <div className={`w-8 text-center font-bold text-lg ${rankColor(e.rank)}`}>
                  {e.rank === 1 ? '🥇' : e.rank === 2 ? '🥈' : e.rank === 3 ? '🥉' : `#${e.rank}`}
                </div>
                <div className="flex-1 text-slate-200 text-sm font-medium capitalize">{e.player}</div>
                <div className="text-violet-300 font-bold font-mono">{e.score.toLocaleString()} pts</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Player lookup */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Player Stats</div>
        <div className="flex gap-2 mb-3">
          {PLAYERS.map(p => (
            <button key={p} onClick={() => setPlayer(p)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${player === p ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
              {p}
            </button>
          ))}
        </div>
        {playerScore && (
          <div className="grid grid-cols-4 gap-2">
            {WINDOWS.map(w => (
              <div key={w} className="bg-slate-900 rounded-lg p-2 text-center">
                <div className="text-slate-500 text-xs">{WINDOW_LABELS[w]}</div>
                <div className="text-violet-300 font-bold font-mono text-lg">{(playerScore.scores?.[w] || 0).toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}
        <div className="mt-2 text-xs text-slate-500 font-mono">ZSCORE leaderboard:{activeWindow} {player}</div>
      </div>
    </div>
  );
}
