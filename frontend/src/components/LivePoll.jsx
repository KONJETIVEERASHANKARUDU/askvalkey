import { useState, useEffect } from 'react';

const PRESET_POLLS = [
  { question: 'Which is better for caching?', options: ['Redis', 'Valkey', 'Memcached', 'Custom'] },
  { question: 'Which Valkey data structure do you use most?', options: ['String', 'Hash', 'Sorted Set', 'List'] },
  { question: 'Which AI feature matters most?', options: ['Semantic Cache', 'Vector Search', 'Agent Memory', 'RAG'] },
  { question: 'Best part of AskValkey?', options: ['Speed', 'Real-time feed', 'Leaderboard', 'All of it'] },
];

const OPTION_COLORS = [
  'bg-violet-600', 'bg-emerald-600', 'bg-amber-600', 'bg-rose-600',
];
const OPTION_BAR_COLORS = [
  'bg-violet-500', 'bg-emerald-500', 'bg-amber-500', 'bg-rose-500',
];

export default function LivePoll() {
  const [polls, setPolls] = useState([]);
  const [activePoll, setActivePoll] = useState(null);
  const [voted, setVoted] = useState({});
  const [creating, setCreating] = useState(false);
  const [customQ, setCustomQ] = useState('');
  const [customOpts, setCustomOpts] = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const clientId = useState(() => `user_${Math.random().toString(36).slice(2, 9)}`)[0];

  const fetchPolls = async () => {
    const res = await fetch('/api/poll/list/all');
    const data = await res.json();
    setPolls(data);
    if (data.length > 0 && !activePoll) setActivePoll(data[0]);
  };

  useEffect(() => { fetchPolls(); }, []);

  // Auto-refresh active poll every 3s
  useEffect(() => {
    if (!activePoll) return;
    const iv = setInterval(async () => {
      const res = await fetch(`/api/poll/${activePoll.pollId}`);
      const data = await res.json();
      if (!data.error) {
        setActivePoll(data);
        setPolls((prev) => prev.map((p) => p.pollId === data.pollId ? data : p));
      }
    }, 3000);
    return () => clearInterval(iv);
  }, [activePoll?.pollId]);

  const createPoll = async (q, opts) => {
    const validOpts = opts.filter((o) => o.trim());
    if (!q.trim() || validOpts.length < 2) return;
    setLoading(true);
    const res = await fetch('/api/poll/create', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: q, options: validOpts }),
    });
    const data = await res.json();
    if (!data.error) {
      await fetchPolls();
      setActivePoll({ ...data, votes: validOpts.map(() => 0), total: 0 });
      setCreating(false);
      setCustomQ('');
      setCustomOpts(['', '', '', '']);
    }
    setLoading(false);
  };

  const vote = async (optionIndex) => {
    if (!activePoll || voted[activePoll.pollId]) return;
    const res = await fetch('/api/poll/vote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pollId: activePoll.pollId, optionIndex, voterKey: clientId }),
    });
    const data = await res.json();
    if (data.error) return;
    setVoted((v) => ({ ...v, [activePoll.pollId]: optionIndex }));
    setActivePoll(data);
    setPolls((prev) => prev.map((p) => p.pollId === data.pollId ? data : p));
  };

  const hasVoted = activePoll && voted[activePoll.pollId] !== undefined;

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">📊 Live Poll</div>
        <div className="text-slate-400 text-sm">
          Votes stored as Valkey <span className="text-violet-300 font-mono">Hash</span> fields.
          Each vote = <span className="text-violet-300 font-mono">HINCRBY</span>.
          Dedup uses <span className="text-violet-300 font-mono">SETEX</span>.
          Results broadcast via <span className="text-violet-300 font-mono">Pub/Sub</span>.
        </div>
      </div>

      {/* Active poll */}
      {activePoll && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
            <span className="text-white font-semibold text-sm">{activePoll.question}</span>
            <span className="text-slate-500 text-xs">{activePoll.total} votes · live every 3s</span>
          </div>
          <div className="p-4 flex flex-col gap-3">
            {activePoll.options.map((opt, i) => {
              const count = activePoll.votes?.[i] || 0;
              const pct = activePoll.total > 0 ? Math.round((count / activePoll.total) * 100) : 0;
              const isMyVote = voted[activePoll.pollId] === i;
              const isWinning = count === Math.max(...(activePoll.votes || [0])) && count > 0;
              return (
                <div key={i}>
                  <button
                    onClick={() => vote(i)}
                    disabled={hasVoted}
                    className={`w-full text-left rounded-xl overflow-hidden transition-all ${
                      hasVoted ? 'cursor-default' : 'hover:scale-[1.01] cursor-pointer'
                    }`}
                  >
                    <div className={`relative px-4 py-3 border ${
                      isMyVote
                        ? 'border-violet-500 bg-violet-900/40'
                        : 'border-slate-700 bg-slate-900'
                    } rounded-xl`}>
                      {/* Progress bar */}
                      {hasVoted && (
                        <div
                          className={`absolute inset-0 rounded-xl opacity-20 transition-all duration-700 ${OPTION_BAR_COLORS[i]}`}
                          style={{ width: `${pct}%` }}
                        />
                      )}
                      <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${OPTION_COLORS[i]}`}>
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className={`text-sm ${isMyVote ? 'text-violet-200 font-semibold' : 'text-white'}`}>
                            {opt}
                          </span>
                          {isMyVote && <span className="text-violet-400 text-xs">← your vote</span>}
                          {isWinning && hasVoted && <span className="text-amber-400 text-xs">🏆 leading</span>}
                        </div>
                        {hasVoted && (
                          <span className="text-slate-300 font-mono text-sm font-bold">{pct}%</span>
                        )}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
          {!hasVoted && (
            <div className="px-4 pb-4 text-slate-500 text-xs text-center">Click an option to vote</div>
          )}
        </div>
      )}

      {/* Quick polls */}
      <div>
        <div className="text-slate-500 text-xs mb-2">Quick polls:</div>
        <div className="flex flex-wrap gap-2">
          {PRESET_POLLS.map((p) => (
            <button
              key={p.question}
              onClick={() => createPoll(p.question, p.options)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-500 text-slate-400 hover:text-white rounded-lg text-xs transition-colors"
            >
              {p.question.slice(0, 30)}…
            </button>
          ))}
          <button
            onClick={() => setCreating((v) => !v)}
            className="px-3 py-1.5 bg-violet-900/40 hover:bg-violet-900/60 border border-violet-700 text-violet-300 rounded-lg text-xs transition-colors"
          >
            + Custom poll
          </button>
        </div>
      </div>

      {/* Custom poll creator */}
      {creating && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 flex flex-col gap-3">
          <input
            value={customQ}
            onChange={(e) => setCustomQ(e.target.value)}
            placeholder="Your question..."
            className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
          />
          {customOpts.map((opt, i) => (
            <input
              key={i}
              value={opt}
              onChange={(e) => setCustomOpts((prev) => prev.map((v, j) => j === i ? e.target.value : v))}
              placeholder={`Option ${String.fromCharCode(65 + i)}${i >= 2 ? ' (optional)' : ''}`}
              className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
            />
          ))}
          <button
            onClick={() => createPoll(customQ, customOpts)}
            disabled={loading}
            className="py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            Create Poll
          </button>
        </div>
      )}

      {/* All polls list */}
      {polls.length > 1 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-700 text-slate-400 text-xs font-semibold uppercase">
            All Polls ({polls.length})
          </div>
          <div className="divide-y divide-slate-700/50">
            {polls.map((p) => (
              <button
                key={p.pollId}
                onClick={() => setActivePoll(p)}
                className={`w-full px-4 py-3 text-left hover:bg-slate-750 transition-colors flex items-center justify-between ${
                  activePoll?.pollId === p.pollId ? 'bg-violet-900/20' : ''
                }`}
              >
                <span className="text-white text-sm truncate">{p.question}</span>
                <span className="text-slate-500 text-xs ml-2 shrink-0">{p.total} votes</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
