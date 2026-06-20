import { useState, useEffect } from 'react';

const ADS = [
  { id: 'ad_valkey', label: 'Valkey — Open Source & Fast', color: 'violet', icon: '⚡' },
  { id: 'ad_breeth', label: 'Breeth — Intent-aware AI Memory', color: 'blue', icon: '🧠' },
  { id: 'ad_react_hyd', label: 'React Hyderabad Meetup', color: 'emerald', icon: '⚛️' },
  { id: 'ad_linux_found', label: 'Linux Foundation Projects', color: 'amber', icon: '🐧' },
  { id: 'ad_hackathon', label: 'Build Beyond Limits 2.0', color: 'rose', icon: '🏆' },
];

const COLOR_MAP = {
  violet: { bar: 'bg-violet-500', badge: 'bg-violet-900 text-violet-300', btn: 'bg-violet-700 hover:bg-violet-600', border: 'border-violet-700/50' },
  blue: { bar: 'bg-blue-500', badge: 'bg-blue-900 text-blue-300', btn: 'bg-blue-700 hover:bg-blue-600', border: 'border-blue-700/50' },
  emerald: { bar: 'bg-emerald-500', badge: 'bg-emerald-900 text-emerald-300', btn: 'bg-emerald-700 hover:bg-emerald-600', border: 'border-emerald-700/50' },
  amber: { bar: 'bg-amber-500', badge: 'bg-amber-900 text-amber-300', btn: 'bg-amber-700 hover:bg-amber-600', border: 'border-amber-700/50' },
  rose: { bar: 'bg-rose-500', badge: 'bg-rose-900 text-rose-300', btn: 'bg-rose-700 hover:bg-rose-600', border: 'border-rose-700/50' },
};

const clientId = `client_${Math.random().toString(36).slice(2, 9)}`;

const HOURS = ['6h ago', '5h ago', '4h ago', '3h ago', '2h ago', '1h ago'];

export default function AdClickTracker() {
  const [stats, setStats] = useState([]);
  const [clicking, setClicking] = useState('');
  const [deduped, setDeduped] = useState({});

  const fetchStats = async () => {
    const res = await fetch('/api/adclick/stats');
    setStats(await res.json());
  };

  useEffect(() => { fetchStats(); }, []);

  const click = async (adId) => {
    setClicking(adId);
    const res = await fetch(`/api/adclick/click/${adId}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clientId }),
    });
    const data = await res.json();
    if (data.deduplicated) {
      setDeduped((d) => ({ ...d, [adId]: true }));
    }
    await fetchStats();
    setClicking('');
  };

  const totalClicks = stats.reduce((s, a) => s + a.totalClicks, 0);
  const maxClicks = Math.max(...stats.map((a) => a.totalClicks), 1);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">📈 Ad Click Aggregator</div>
        <div className="text-slate-400 text-sm">
          Clicks counted with Valkey <span className="text-violet-300 font-mono">INCR</span>.
          Deduplication uses <span className="text-violet-300 font-mono">SETEX</span> (1 click per user/hour).
          Hourly buckets use time-bucketed keys. Ranked by <span className="text-violet-300 font-mono">Sorted Set</span>.
        </div>
      </div>

      {/* Total */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-3 text-center">
          <div className="text-3xl font-bold text-white">{totalClicks.toLocaleString()}</div>
          <div className="text-slate-400 text-xs mt-1">Total Clicks</div>
        </div>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-3 text-center">
          <div className="text-3xl font-bold text-violet-300">{stats.length}</div>
          <div className="text-slate-400 text-xs mt-1">Active Ads</div>
        </div>
      </div>

      {/* Ads with click buttons */}
      <div className="flex flex-col gap-3">
        {stats.map((ad, rank) => {
          const colors = COLOR_MAP[ADS.find((a) => a.id === ad.id)?.color] || COLOR_MAP.violet;
          const icon = ADS.find((a) => a.id === ad.id)?.icon || '📢';
          const pct = Math.round((ad.totalClicks / maxClicks) * 100);
          const isDeduped = deduped[ad.id];
          const maxHourly = Math.max(...(ad.hourly || [0]), 1);

          return (
            <div key={ad.id} className={`bg-slate-800 rounded-xl border ${colors.border} overflow-hidden`}>
              <div className="p-4">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{icon}</span>
                    <div>
                      <div className="text-white text-sm font-semibold">{ad.label}</div>
                      <div className="text-slate-500 text-xs font-mono">ad:{ad.id}:clicks</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-1 rounded text-xs font-bold ${colors.badge}`}>
                      #{rank + 1}
                    </span>
                    <span className="text-white font-bold text-lg">{ad.totalClicks}</span>
                  </div>
                </div>

                {/* Click bar */}
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden mb-3">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${colors.bar}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>

                {/* Hourly sparkline */}
                {ad.hourly && (
                  <div className="mb-3">
                    <div className="text-slate-500 text-xs mb-1">Last 6 hours</div>
                    <div className="flex items-end gap-1 h-8">
                      {ad.hourly.map((v, i) => (
                        <div key={i} className="flex-1 flex flex-col items-center gap-0.5">
                          <div
                            className={`w-full rounded-t transition-all ${colors.bar} opacity-70`}
                            style={{ height: `${maxHourly > 0 ? Math.max(4, Math.round((v / maxHourly) * 28)) : 4}px` }}
                            title={`${HOURS[i]}: ${v} clicks`}
                          />
                        </div>
                      ))}
                    </div>
                    <div className="flex justify-between text-slate-600 text-xs mt-0.5">
                      <span>6h ago</span>
                      <span>now</span>
                    </div>
                  </div>
                )}

                <button
                  onClick={() => click(ad.id)}
                  disabled={clicking === ad.id}
                  className={`w-full py-2 rounded-lg text-white text-sm font-semibold transition-colors ${
                    isDeduped
                      ? 'bg-slate-700 cursor-not-allowed text-slate-400'
                      : colors.btn
                  }`}
                >
                  {clicking === ad.id
                    ? 'Recording…'
                    : isDeduped
                    ? '✓ Already clicked (SETEX dedup active for 1h)'
                    : `Click Ad → INCR ad:${ad.id}:clicks`}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="text-center">
        <button onClick={fetchStats} className="text-slate-500 hover:text-white text-xs transition-colors">
          ↻ Refresh stats
        </button>
      </div>
    </div>
  );
}
