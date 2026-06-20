import { useState, useEffect } from 'react';

const DEMO_USERS = ['alice', 'bob', 'charlie', 'diana', 'eve', 'frank', 'grace', 'henry'];
const today = new Date().toISOString().slice(0, 10);
const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString().slice(0, 10);

export default function BitmapAnalytics() {
  const [weekData, setWeekData] = useState([]);
  const [userId, setUserId] = useState('alice');
  const [checkDate, setCheckDate] = useState(today);
  const [trackResult, setTrackResult] = useState(null);
  const [checkResult, setCheckResult] = useState(null);
  const [bitopResult, setBitopResult] = useState(null);
  const [bitopDate1, setBitopDate1] = useState(today);
  const [bitopDate2, setBitopDate2] = useState(yesterday);
  const [bitopOp, setBitopOp] = useState('AND');

  const loadWeek = async () => {
    const r = await fetch('/api/bitmap/week').catch(() => null);
    if (r?.ok) setWeekData(await r.json());
  };

  useEffect(() => { loadWeek(); }, []);

  const track = async () => {
    const r = await fetch('/api/bitmap/track', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, date: today }),
    }).catch(() => null);
    if (r?.ok) { setTrackResult(await r.json()); await loadWeek(); }
  };

  const bulkTrack = async () => {
    const users = DEMO_USERS.slice(0, Math.floor(Math.random() * 6) + 3);
    await Promise.all(users.map((u) =>
      fetch('/api/bitmap/track', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u, date: today }),
      })
    ));
    // Also add some to yesterday
    const yUsers = DEMO_USERS.slice(0, Math.floor(Math.random() * 5) + 2);
    await Promise.all(yUsers.map((u) =>
      fetch('/api/bitmap/track', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: u, date: yesterday }),
      })
    ));
    await loadWeek();
  };

  const check = async () => {
    const r = await fetch('/api/bitmap/check', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, date: checkDate }),
    }).catch(() => null);
    if (r?.ok) setCheckResult(await r.json());
  };

  const bitop = async () => {
    const r = await fetch('/api/bitmap/bitop', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ op: bitopOp, date1: bitopDate1, date2: bitopDate2 }),
    }).catch(() => null);
    if (r?.ok) setBitopResult(await r.json());
  };

  const maxCount = Math.max(...weekData.map((d) => d.activeUsers), 1);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Bitmap Analytics — DAU Tracker</h2>
        <p className="text-slate-400 text-sm">Daily Active Users — <code className="text-emerald-400">SETBIT</code> / <code className="text-emerald-400">GETBIT</code> / <code className="text-emerald-400">BITCOUNT</code> / <code className="text-emerald-400">BITOP</code></p>
      </div>

      {/* Memory efficiency callout */}
      <div className="bg-amber-900/30 border border-amber-700 rounded-xl p-4 flex gap-4 items-center">
        <div className="text-3xl">📊</div>
        <div>
          <div className="text-amber-300 font-bold">Extreme memory efficiency</div>
          <div className="text-slate-400 text-sm">Track <span className="text-white font-semibold">10,000 users</span> per day in just <span className="text-emerald-400 font-semibold">~1.25 KB</span> (1 bit per user ID offset)</div>
        </div>
      </div>

      {/* Weekly chart */}
      <div className="bg-slate-800 rounded-xl p-4">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-slate-300 font-semibold">Daily Active Users — Last 7 Days</h3>
          <div className="flex gap-2">
            <button onClick={track} className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded-lg">SETBIT me today</button>
            <button onClick={bulkTrack} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">Simulate activity</button>
          </div>
        </div>
        <div className="flex items-end gap-2 h-32">
          {weekData.map((d) => {
            const h = maxCount > 0 ? Math.max(4, (d.activeUsers / maxCount) * 112) : 4;
            const isToday = d.date === today;
            return (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1">
                <div className="text-slate-300 text-xs font-bold">{d.activeUsers}</div>
                <div className={`w-full rounded-t-md transition-all ${isToday ? 'bg-blue-500' : 'bg-slate-600'}`} style={{ height: `${h}px` }} />
                <div className={`text-xs ${isToday ? 'text-blue-400 font-semibold' : 'text-slate-600'}`}>
                  {isToday ? 'Today' : d.date.slice(5)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Track + Check */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Track */}
        <div className="bg-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-slate-300 font-semibold">SETBIT — Mark Active</h3>
          <div className="flex gap-2">
            <select value={userId} onChange={(e) => setUserId(e.target.value)} className="flex-1 bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
              {DEMO_USERS.map((u) => <option key={u}>{u}</option>)}
            </select>
            <button onClick={track} className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg text-sm font-medium">SETBIT</button>
          </div>
          {trackResult && (
            <div className="bg-slate-900 rounded-lg p-3 text-xs font-mono space-y-1">
              <div className="text-slate-400">SETBIT bitmap:activity:{trackResult.day} {trackResult.offset} 1</div>
              <div className={trackResult.wasAlreadyActive ? 'text-amber-400' : 'text-emerald-400'}>
                {trackResult.wasAlreadyActive ? '⚡ Was already active today' : '✅ New active user!'} — {trackResult.activeCount} total today
              </div>
            </div>
          )}
        </div>

        {/* Check */}
        <div className="bg-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-slate-300 font-semibold">GETBIT — Was User Active?</h3>
          <div className="flex gap-2 flex-wrap">
            <select value={userId} onChange={(e) => setUserId(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
              {DEMO_USERS.map((u) => <option key={u}>{u}</option>)}
            </select>
            <input type="date" value={checkDate} onChange={(e) => setCheckDate(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none" />
            <button onClick={check} className="bg-violet-600 hover:bg-violet-700 text-white px-3 py-2 rounded-lg text-sm font-medium">GETBIT</button>
          </div>
          {checkResult && (
            <div className={`px-3 py-2 rounded-lg text-sm font-semibold ${checkResult.active ? 'bg-emerald-900/40 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
              {checkResult.active ? `✅ ${checkResult.userId} was active on ${checkResult.day}` : `❌ ${checkResult.userId} was NOT active on ${checkResult.day}`}
            </div>
          )}
        </div>
      </div>

      {/* BITOP */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="text-slate-300 font-semibold">BITOP — Set Operations Across Days</h3>
        <div className="flex gap-2 flex-wrap items-end">
          <div>
            <label className="text-slate-400 text-xs block mb-1">Operation</label>
            <select value={bitopOp} onChange={(e) => setBitopOp(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
              {['AND', 'OR', 'XOR'].map((o) => <option key={o}>{o}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs block mb-1">Date 1</label>
            <input type="date" value={bitopDate1} onChange={(e) => setBitopDate1(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none" />
          </div>
          <div>
            <label className="text-slate-400 text-xs block mb-1">Date 2</label>
            <input type="date" value={bitopDate2} onChange={(e) => setBitopDate2(e.target.value)} className="bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none" />
          </div>
          <button onClick={bitop} className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-sm font-medium">Run BITOP</button>
        </div>
        {bitopResult && (
          <div className="bg-slate-900 rounded-lg p-4 space-y-2 text-sm">
            <div className="font-mono text-slate-400 text-xs">BITOP {bitopResult.op} result {bitopResult.date1} {bitopResult.date2}</div>
            <div className="grid grid-cols-3 gap-3 mt-2">
              <div className="text-center"><div className="text-xl font-bold text-blue-400">{bitopResult.day1Count}</div><div className="text-slate-500 text-xs">{bitopResult.date1}</div></div>
              <div className="text-center"><div className="text-xl font-bold text-violet-400">{bitopResult.result}</div>
                <div className="text-slate-500 text-xs">{bitopOp === 'AND' ? 'Active BOTH days' : bitopOp === 'OR' ? 'Active EITHER day' : 'Active ONE day only'}</div>
              </div>
              <div className="text-center"><div className="text-xl font-bold text-amber-400">{bitopResult.day2Count}</div><div className="text-slate-500 text-xs">{bitopResult.date2}</div></div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
