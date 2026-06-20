import { useState, useEffect } from 'react';

export default function SessionStore() {
  const [sessions, setSessions] = useState([]);
  const [userId, setUserId] = useState('veera');
  const [role, setRole] = useState('user');
  const [activeSession, setActiveSession] = useState(() => localStorage.getItem('demo_session') || '');
  const [sessionData, setSessionData] = useState(null);
  const [msg, setMsg] = useState(null);

  const loadActive = async () => {
    const r = await fetch('/api/session/all/active').catch(() => null);
    if (r?.ok) setSessions(await r.json());
  };

  const validateSession = async (sid = activeSession) => {
    if (!sid) return;
    const r = await fetch(`/api/session/${sid}`).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      if (d.valid) setSessionData(d);
      else { setSessionData(null); setActiveSession(''); localStorage.removeItem('demo_session'); }
    } else {
      setSessionData(null); setActiveSession(''); localStorage.removeItem('demo_session');
    }
  };

  useEffect(() => { loadActive(); if (activeSession) validateSession(activeSession); const id = setInterval(loadActive, 4000); return () => clearInterval(id); }, []);

  const login = async () => {
    const r = await fetch('/api/session/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, role }),
    }).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      setActiveSession(d.sessionId);
      localStorage.setItem('demo_session', d.sessionId);
      setMsg({ type: 'ok', text: `Session created: ${d.sessionId.slice(0, 16)}…` });
      await validateSession(d.sessionId);
      await loadActive();
    }
  };

  const logout = async () => {
    if (!activeSession) return;
    await fetch(`/api/session/${activeSession}`, { method: 'DELETE' }).catch(() => {});
    setActiveSession(''); setSessionData(null); localStorage.removeItem('demo_session');
    setMsg({ type: 'ok', text: 'Logged out' });
    await loadActive();
  };

  const refresh = async () => { await validateSession(); await loadActive(); };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Session Store</h2>
        <p className="text-slate-400 text-sm">Sliding window sessions — <code className="text-emerald-400">HSET</code> + <code className="text-emerald-400">EXPIRE</code> refresh on every access</p>
      </div>

      {msg && (
        <div className={`px-4 py-2 rounded-lg text-sm flex justify-between ${msg.type === 'ok' ? 'bg-emerald-900/40 border border-emerald-700 text-emerald-300' : 'bg-red-900/40 border border-red-700 text-red-300'}`}>
          {msg.text}<button onClick={() => setMsg(null)} className="text-xs opacity-60">✕</button>
        </div>
      )}

      {/* Login form */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="text-slate-300 font-semibold">Create Session</h3>
        <div className="flex gap-2 flex-wrap">
          <input value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="userId" className="flex-1 min-w-32 bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none" />
          <select value={role} onChange={(e) => setRole(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
            {['user', 'admin', 'moderator', 'viewer'].map((r) => <option key={r}>{r}</option>)}
          </select>
          <button onClick={login} className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Login</button>
          {activeSession && <button onClick={logout} className="bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Logout</button>}
        </div>
      </div>

      {/* Active session card */}
      {sessionData && (
        <div className="bg-blue-900/30 border-2 border-blue-600 rounded-xl p-4">
          <div className="flex justify-between items-start mb-3">
            <div>
              <div className="text-blue-300 font-bold text-lg">✅ Active Session</div>
              <div className="text-slate-400 text-xs font-mono mt-1">{activeSession}</div>
            </div>
            <div className="text-right">
              <div className="text-white font-semibold">{sessionData.ttl}s remaining</div>
              <button onClick={refresh} className="text-blue-400 text-xs hover:text-blue-300 mt-1">Refresh TTL ↻</button>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3 text-sm">
            {[['User', sessionData.userId], ['Role', sessionData.role], ['Login', new Date(parseInt(sessionData.loginAt)).toLocaleTimeString()]].map(([k, v]) => (
              <div key={k} className="bg-slate-900/50 rounded-lg p-2">
                <div className="text-slate-500 text-xs">{k}</div>
                <div className="text-white font-semibold">{v}</div>
              </div>
            ))}
          </div>
          {/* TTL bar */}
          <div className="mt-3">
            <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${Math.min(100, (sessionData.ttl / 1800) * 100)}%` }} />
            </div>
            <div className="flex justify-between text-xs text-slate-500 mt-1"><span>0</span><span>30 min</span></div>
          </div>
        </div>
      )}

      {/* All sessions */}
      <div className="bg-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <h3 className="text-slate-300 font-semibold">All Active Sessions ({sessions.length})</h3>
          <span className="text-slate-500 text-xs font-mono">KEYS session:*</span>
        </div>
        {sessions.length === 0 ? (
          <div className="px-4 py-6 text-center text-slate-500 text-sm">No active sessions. Create one above.</div>
        ) : (
          <div className="divide-y divide-slate-700 max-h-64 overflow-y-auto">
            {sessions.map((s) => (
              <div key={s.sessionId} className={`flex items-center justify-between px-4 py-3 text-sm ${s.sessionId === activeSession ? 'bg-blue-900/20' : ''}`}>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium">{s.userId}</span>
                    <span className={`text-xs px-2 py-0.5 rounded ${s.role === 'admin' ? 'bg-red-900 text-red-300' : 'bg-slate-700 text-slate-300'}`}>{s.role}</span>
                    {s.sessionId === activeSession && <span className="text-xs bg-blue-900 text-blue-300 px-2 py-0.5 rounded">You</span>}
                  </div>
                  <div className="text-slate-500 text-xs font-mono mt-0.5">{s.sessionId.slice(0, 20)}…</div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-sm ${s.ttl < 300 ? 'text-amber-400' : 'text-emerald-400'}`}>{s.ttl}s</div>
                  <div className="text-slate-600 text-xs">TTL remaining</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pattern info */}
      <div className="bg-slate-800 rounded-xl p-4 font-mono text-xs space-y-2 text-slate-400">
        <div><span className="text-blue-400">LOGIN:</span>  SET session:{'{'}id{'}'} userId name role user loginAt {'{ts}'} EX 1800</div>
        <div><span className="text-emerald-400">ACCESS:</span> HSET session:{'{'}id{'}'} lastSeen {'{ts}'}; EXPIRE session:{'{'}id{'}'} 1800</div>
        <div><span className="text-red-400">LOGOUT:</span> DEL session:{'{'}id{'}'}</div>
        <div className="text-slate-600 pt-1">Sliding window: TTL resets on every request → user stays logged in while active</div>
      </div>
    </div>
  );
}
