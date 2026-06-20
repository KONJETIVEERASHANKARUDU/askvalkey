import { useState, useEffect, useRef } from 'react';

const TOPICS_PRESET = ['#Valkey', '#BuildBeyondLimits', '#React', '#Hackathon', '#AI', '#NodeJS', '#CloudComputing', '#OpenSource', '#AmazonHYD'];

export default function TrendingTopics() {
  const [topics, setTopics] = useState([]);
  const [seeded, setSeeded] = useState(false);
  const [custom, setCustom] = useState('');
  const [autoDecay, setAutoDecay] = useState(false);
  const timerRef = useRef(null);

  async function load() {
    const res = await fetch('/api/trending/top?limit=10').then(r => r.json());
    setTopics(res.topics || []);
  }

  async function seed() {
    await fetch('/api/trending/seed', { method: 'POST' });
    setSeeded(true);
    load();
  }

  async function hit(topic) {
    await fetch('/api/trending/hit', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    load();
  }

  async function decay() {
    await fetch('/api/trending/decay', { method: 'POST' });
    load();
  }

  async function clear() {
    await fetch('/api/trending/clear', { method: 'DELETE' });
    setSeeded(false);
    setTopics([]);
  }

  useEffect(() => {
    if (autoDecay) {
      timerRef.current = setInterval(() => { decay(); }, 3000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [autoDecay]);

  useEffect(() => { load(); }, []);

  const maxScore = topics[0]?.trendScore || 1;

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔥 Trending Topics</h2>
        <p className="text-slate-400 text-xs">ZINCRBY · ZREVRANGEBYSCORE · ZREMRANGEBYRANK — Time-decay trending score</p>
      </div>

      {/* Controls */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex flex-wrap gap-2 mb-3">
          <button onClick={seed}
            className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            🌱 Seed Topics
          </button>
          <button onClick={decay}
            className="bg-orange-700 hover:bg-orange-600 text-white text-sm px-4 py-1.5 rounded-lg font-medium">
            📉 Apply Decay
          </button>
          <button onClick={() => setAutoDecay(a => !a)}
            className={`text-sm px-4 py-1.5 rounded-lg font-medium transition-colors ${autoDecay ? 'bg-red-700 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
            {autoDecay ? '⏸ Stop Auto-Decay' : '▶ Auto-Decay (3s)'}
          </button>
          <button onClick={clear} className="ml-auto text-xs text-slate-500 hover:text-red-400">🗑 Clear</button>
        </div>

        {/* Preset topics */}
        <div className="text-slate-400 text-xs font-semibold uppercase mb-1">Click to boost</div>
        <div className="flex flex-wrap gap-1.5">
          {TOPICS_PRESET.map(t => (
            <button key={t} onClick={() => hit(t)}
              className="bg-slate-700 hover:bg-violet-700 text-slate-300 hover:text-white text-xs px-2.5 py-1 rounded-full transition-colors font-medium">
              {t}
            </button>
          ))}
        </div>

        {/* Custom topic */}
        <div className="flex gap-2 mt-2">
          <input value={custom} onChange={e => setCustom(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && custom) { hit(custom); setCustom(''); } }}
            placeholder="#CustomTopic"
            className="flex-1 bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:border-violet-500" />
          <button onClick={() => { if (custom) { hit(custom); setCustom(''); } }}
            className="bg-violet-700 hover:bg-violet-600 text-white text-sm px-3 py-1.5 rounded-lg font-medium">
            Hit
          </button>
        </div>
      </div>

      {/* Trending chart */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex justify-between items-center mb-3">
          <div className="text-slate-400 text-xs font-semibold uppercase">Top Trending</div>
          <button onClick={load} className="text-xs text-slate-500 hover:text-slate-300">↺</button>
        </div>
        {topics.length === 0 && <p className="text-slate-500 text-sm text-center py-4">Seed topics to see trending…</p>}
        {topics.map(t => (
          <div key={t.topic} className="mb-3">
            <div className="flex justify-between items-center mb-1">
              <div className="flex items-center gap-2">
                <span className="text-slate-500 text-xs w-5 text-center">#{t.rank}</span>
                <button onClick={() => hit(t.topic)} className="text-slate-200 text-sm font-medium hover:text-violet-300 transition-colors">
                  {t.topic}
                </button>
              </div>
              <div className="flex gap-3 text-xs">
                <span className="text-slate-400">{t.hits} hits</span>
                <span className="text-violet-300 font-mono font-bold">{t.trendScore.toLocaleString()}</span>
              </div>
            </div>
            <div className="h-1.5 bg-slate-700 rounded-full">
              <div className="h-1.5 bg-gradient-to-r from-violet-500 to-pink-500 rounded-full transition-all duration-500"
                style={{ width: `${(t.trendScore / maxScore) * 100}%` }} />
            </div>
          </div>
        ))}
        <div className="mt-2 text-xs font-mono text-slate-500">ZREVRANGEBYSCORE trending:topics +inf -inf WITHSCORES LIMIT 0 10</div>
      </div>
    </div>
  );
}
