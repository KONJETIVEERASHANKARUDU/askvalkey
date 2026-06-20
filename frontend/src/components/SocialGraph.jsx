import { useState, useEffect } from 'react';

const USERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank'];

export default function SocialGraph() {
  const [viewer, setViewer] = useState('alice');
  const [stats, setStats] = useState({});
  const [following, setFollowing] = useState([]);
  const [followers, setFollowers] = useState([]);
  const [mutual, setMutual] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [compareUser, setCompareUser] = useState('bob');
  const [log, setLog] = useState([]);

  const addLog = msg => setLog(l => [{ msg, ts: Date.now() }, ...l.slice(0, 14)]);

  async function loadUser(u) {
    const [s, f, fl] = await Promise.all([
      fetch(`/api/social/stats/${u}`).then(r => r.json()),
      fetch(`/api/social/following/${u}`).then(r => r.json()),
      fetch(`/api/social/followers/${u}`).then(r => r.json()),
    ]);
    setStats(s);
    setFollowing(f.following || []);
    setFollowers(fl.followers || []);
  }

  useEffect(() => { loadUser(viewer); }, [viewer]);

  async function follow(to) {
    await fetch('/api/social/follow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: viewer, to }) });
    addLog(`${viewer} followed ${to} → SADD social:following:${viewer} ${to}`);
    loadUser(viewer);
  }

  async function unfollow(to) {
    await fetch('/api/social/unfollow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ from: viewer, to }) });
    addLog(`${viewer} unfollowed ${to} → SREM social:following:${viewer} ${to}`);
    loadUser(viewer);
  }

  async function getMutual() {
    const res = await fetch(`/api/social/mutual?a=${viewer}&b=${compareUser}`).then(r => r.json());
    setMutual(res.mutual || []);
    addLog(`SINTER social:following:${viewer} social:following:${compareUser} → [${(res.mutual||[]).join(', ')}]`);
  }

  async function getSuggestions() {
    const res = await fetch(`/api/social/suggest?user=${viewer}`).then(r => r.json());
    setSuggestions(res.suggestions || []);
    addLog(`SDIFF friends-of-friends / already-following → [${(res.suggestions||[]).join(', ')}]`);
  }

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">👥 Social Graph</h2>
        <p className="text-slate-400 text-xs">SADD · SREM · SINTER · SUNION · SDIFF — Set operations</p>
      </div>

      {/* Viewer selector */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">View as</div>
        <div className="flex flex-wrap gap-2">
          {USERS.map(u => (
            <button key={u} onClick={() => setViewer(u)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${viewer === u ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {u}
            </button>
          ))}
        </div>
        <div className="flex gap-4 mt-3 text-sm">
          <span className="text-slate-400">Following: <span className="text-violet-300 font-bold">{stats.followingCount ?? '–'}</span></span>
          <span className="text-slate-400">Followers: <span className="text-emerald-300 font-bold">{stats.followerCount ?? '–'}</span></span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Following */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Following</div>
          <div className="flex flex-wrap gap-1 mb-3">
            {following.map(u => (
              <span key={u} className="bg-violet-900/40 text-violet-300 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                {u}
                <button onClick={() => unfollow(u)} className="text-red-400 hover:text-red-300 ml-1 text-xs">✕</button>
              </span>
            ))}
            {!following.length && <span className="text-slate-500 text-xs">None yet</span>}
          </div>
          <div className="text-slate-400 text-xs font-semibold uppercase mb-1">Follow</div>
          <div className="flex flex-wrap gap-1">
            {USERS.filter(u => u !== viewer && !following.includes(u)).map(u => (
              <button key={u} onClick={() => follow(u)}
                className="bg-slate-700 hover:bg-violet-700 text-slate-300 text-xs px-2 py-1 rounded-full transition-colors">
                + {u}
              </button>
            ))}
          </div>
        </div>

        {/* Followers */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Followers</div>
          <div className="flex flex-wrap gap-1">
            {followers.map(u => (
              <span key={u} className="bg-emerald-900/40 text-emerald-300 text-xs px-2 py-1 rounded-full">{u}</span>
            ))}
            {!followers.length && <span className="text-slate-500 text-xs">No followers yet</span>}
          </div>
        </div>
      </div>

      {/* Set operations */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Set Operations</div>
        <div className="flex flex-wrap gap-3">
          <select value={compareUser} onChange={e => setCompareUser(e.target.value)}
            className="bg-slate-700 text-slate-200 rounded px-2 py-1 text-sm border border-slate-600">
            {USERS.filter(u => u !== viewer).map(u => <option key={u} value={u}>{u}</option>)}
          </select>
          <button onClick={getMutual}
            className="bg-blue-700 hover:bg-blue-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium">
            SINTER (mutual follows)
          </button>
          <button onClick={getSuggestions}
            className="bg-emerald-700 hover:bg-emerald-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium">
            SDIFF (suggestions)
          </button>
        </div>
        {mutual !== null && (
          <div className="mt-3 bg-slate-900 rounded p-2 text-xs">
            <span className="text-slate-400">Mutual follows with {compareUser}: </span>
            {mutual.length ? mutual.map(u => <span key={u} className="text-blue-300 mr-2">{u}</span>) : <span className="text-slate-500">none</span>}
          </div>
        )}
        {suggestions.length > 0 && (
          <div className="mt-2 bg-slate-900 rounded p-2 text-xs">
            <span className="text-slate-400">Suggested for {viewer}: </span>
            {suggestions.map(u => (
              <button key={u} onClick={() => follow(u)} className="text-emerald-300 mr-2 hover:underline">+{u}</button>
            ))}
          </div>
        )}
      </div>

      {/* Command log */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Valkey Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Perform an action to see commands…</p>}
        {log.map((l, i) => (
          <div key={i} className="font-mono text-xs text-emerald-300 mb-1">{l.msg}</div>
        ))}
      </div>
    </div>
  );
}
