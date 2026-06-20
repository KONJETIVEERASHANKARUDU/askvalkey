import { useState, useEffect, useRef } from 'react';

const ROOMS = ['global', 'hackathon', 'valkey', 'react'];
const DEMO_USERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank'];

export default function LivePresence() {
  const [room, setRoom] = useState('global');
  const [userId, setUserId] = useState('alice');
  const [online, setOnline] = useState([]);
  const [typing, setTyping] = useState([]);
  const [joined, setJoined] = useState(false);
  const pingRef = useRef(null);
  const [demoActive, setDemoActive] = useState(false);

  async function loadOnline() {
    const res = await fetch('/api/presence/online').then(r => r.json());
    setOnline(res.users || []);
  }

  async function loadTyping() {
    const res = await fetch(`/api/presence/typing/${room}`).then(r => r.json());
    setTyping(res.typing || []);
  }

  async function join() {
    await fetch('/api/presence/ping', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, room, activity: 'active' }),
    });
    setJoined(true);
    loadOnline();
  }

  async function leave() {
    await fetch('/api/presence/leave', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    setJoined(false);
    clearInterval(pingRef.current);
    loadOnline();
  }

  async function simulateTyping() {
    await fetch('/api/presence/typing', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, room }),
    });
    loadTyping();
    setTimeout(loadTyping, 5500); // clear after 5s TTL
  }

  async function addDemoUsers() {
    const others = DEMO_USERS.filter(u => u !== userId);
    const picked = others.slice(0, 4);
    for (const u of picked) {
      await fetch('/api/presence/ping', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u, room: ROOMS[Math.floor(Math.random() * ROOMS.length)], activity: ['browsing', 'typing', 'idle'][Math.floor(Math.random()*3)] }),
      });
    }
    setDemoActive(true);
    loadOnline();
  }

  // Ping every 15s while joined
  useEffect(() => {
    if (joined) {
      pingRef.current = setInterval(() => {
        fetch('/api/presence/ping', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId, room, activity: 'active' }),
        });
      }, 15000);
    }
    return () => clearInterval(pingRef.current);
  }, [joined, userId, room]);

  useEffect(() => {
    loadOnline();
    loadTyping();
    const t = setInterval(() => { loadOnline(); loadTyping(); }, 5000);
    return () => clearInterval(t);
  }, [room]);

  const activityColor = a => ({
    active: 'bg-emerald-500', browsing: 'bg-blue-500', typing: 'bg-yellow-500', idle: 'bg-slate-500',
  }[a] || 'bg-slate-500');

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">👁 Live Presence</h2>
        <p className="text-slate-400 text-xs">ZADD score=timestamp · ZREMRANGEBYSCORE · SETEX — Who's online right now</p>
      </div>

      {/* Join/Leave */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <div className="text-slate-400 text-xs mb-1">You are</div>
            <div className="flex gap-1">
              {DEMO_USERS.slice(0, 4).map(u => (
                <button key={u} onClick={() => setUserId(u)}
                  className={`px-2 py-1 rounded text-xs font-medium ${userId === u ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
                  {u}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-slate-400 text-xs mb-1">Room</div>
            <div className="flex gap-1">
              {ROOMS.map(r => (
                <button key={r} onClick={() => setRoom(r)}
                  className={`px-2 py-1 rounded text-xs font-medium ${room === r ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
                  #{r}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex gap-2 mt-3">
          <button onClick={joined ? leave : join}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${joined ? 'bg-red-700 hover:bg-red-600 text-white' : 'bg-emerald-700 hover:bg-emerald-600 text-white'}`}>
            {joined ? '👋 Leave' : '🚪 Join'}
          </button>
          <button onClick={simulateTyping} disabled={!joined}
            className="bg-yellow-700 hover:bg-yellow-600 disabled:opacity-50 text-white text-sm px-3 py-2 rounded-lg font-medium">
            ✍️ Typing…
          </button>
          <button onClick={addDemoUsers}
            className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-sm px-3 py-2 rounded-lg">
            👥 Add Demo Users
          </button>
        </div>
        <div className="mt-2 text-xs text-slate-500 font-mono">
          ZADD presence:online {Date.now()} {userId}  |  ZREMRANGEBYSCORE presence:online -inf {Date.now() - 30000}
        </div>
      </div>

      {/* Online users */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Online ({online.length})</div>
          <button onClick={loadOnline} className="text-xs text-slate-500 hover:text-slate-300">↺</button>
        </div>
        {online.length === 0 && <p className="text-slate-500 text-sm">No one online — Join first!</p>}
        <div className="grid grid-cols-2 gap-2">
          {online.map(u => (
            <div key={u.userId} className="flex items-center gap-2 bg-slate-900 rounded-lg p-2">
              <div className={`w-2 h-2 rounded-full ${activityColor(u.activity)}`} />
              <div className="flex-1 min-w-0">
                <div className="text-slate-200 text-xs font-medium">{u.userId}</div>
                <div className="text-slate-500 text-xs truncate">{u.room} · {u.activity}</div>
              </div>
              <div className="text-slate-600 text-xs">{u.idleFor}s</div>
            </div>
          ))}
        </div>
      </div>

      {/* Typing */}
      {typing.length > 0 && (
        <div className="bg-yellow-900/20 border border-yellow-700/40 rounded-xl p-3">
          <div className="text-yellow-400 text-xs font-semibold">✍️ Typing in #{room}</div>
          <div className="text-slate-300 text-sm mt-1">{typing.join(', ')} {typing.length === 1 ? 'is' : 'are'} typing…</div>
        </div>
      )}
    </div>
  );
}
