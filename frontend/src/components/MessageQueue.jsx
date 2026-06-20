import { useState, useEffect } from 'react';

const QUEUES = ['tasks', 'emails', 'notifications', 'jobs', 'events'];

const QUEUE_COLORS = {
  tasks: 'text-violet-300 bg-violet-900/30 border-violet-700',
  emails: 'text-blue-300 bg-blue-900/30 border-blue-700',
  notifications: 'text-amber-300 bg-amber-900/30 border-amber-700',
  jobs: 'text-emerald-300 bg-emerald-900/30 border-emerald-700',
  events: 'text-rose-300 bg-rose-900/30 border-rose-700',
};

const SAMPLE_MESSAGES = {
  tasks: ['Reindex search cache', 'Clear expired keys', 'Sync leaderboard', 'Batch process embeddings'],
  emails: ['Welcome email to new user', 'Password reset for alice@ex.com', 'Weekly digest', 'Hackathon reminder'],
  notifications: ['Quiz score updated', 'New poll created', 'Cache hit rate alert', 'Server memory warning'],
  jobs: ['Generate thumbnail', 'Export report to PDF', 'Compress log files', 'Backup Valkey snapshot'],
  events: ['user_login: session_42', 'question_asked: "What is Valkey?"', 'cache_miss: key expired', 'quiz_completed: 850pts'],
};

function timeAgo(ms) {
  const s = Math.floor((Date.now() - ms) / 1000);
  if (s < 60) return `${s}s ago`;
  return `${Math.floor(s / 60)}m ago`;
}

export default function MessageQueue() {
  const [selectedQueue, setSelectedQueue] = useState('tasks');
  const [summary, setSummary] = useState([]);
  const [queueData, setQueueData] = useState(null);
  const [customMsg, setCustomMsg] = useState('');
  const [priority, setPriority] = useState('normal');
  const [popping, setPopping] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [lastPop, setLastPop] = useState(null);

  const fetchSummary = async () => {
    const res = await fetch('/api/queue/all/summary');
    setSummary(await res.json());
  };

  const fetchQueue = async (name) => {
    const res = await fetch(`/api/queue/${name}`);
    setQueueData(await res.json());
  };

  useEffect(() => { fetchSummary(); }, []);
  useEffect(() => { fetchQueue(selectedQueue); }, [selectedQueue]);

  const push = async (msg) => {
    const message = msg || customMsg.trim();
    if (!message) return;
    setPushing(true);
    await fetch('/api/queue/push', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queue: selectedQueue, message, priority }),
    });
    setCustomMsg('');
    await fetchQueue(selectedQueue);
    await fetchSummary();
    setPushing(false);
  };

  const pop = async () => {
    setPopping(true);
    const res = await fetch('/api/queue/pop', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queue: selectedQueue }),
    });
    const data = await res.json();
    if (data.ok) setLastPop(data.item);
    await fetchQueue(selectedQueue);
    await fetchSummary();
    setPopping(false);
  };

  const clear = async () => {
    await fetch(`/api/queue/${selectedQueue}/clear`, { method: 'DELETE' });
    setQueueData(null);
    setLastPop(null);
    await fetchQueue(selectedQueue);
    await fetchSummary();
  };

  const qInfo = summary.find((s) => s.queue === selectedQueue);

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">📬 Message Queue</div>
        <div className="text-slate-400 text-sm">
          Valkey <span className="text-violet-300 font-mono">List</span> as a queue.
          Push with <span className="text-violet-300 font-mono">LPUSH</span>/<span className="text-violet-300 font-mono">RPUSH</span>,
          pop with <span className="text-violet-300 font-mono">LPOP</span>.
          Priority = push to front.
        </div>
      </div>

      {/* Queue summary grid */}
      <div className="grid grid-cols-5 gap-2">
        {summary.map((s) => (
          <button
            key={s.queue}
            onClick={() => setSelectedQueue(s.queue)}
            className={`rounded-xl p-3 border text-center transition-all ${
              selectedQueue === s.queue
                ? QUEUE_COLORS[s.queue]
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'
            }`}
          >
            <div className="font-bold text-lg">{s.pending}</div>
            <div className="text-xs capitalize">{s.queue}</div>
          </button>
        ))}
      </div>

      {/* Push form */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 flex flex-col gap-3">
        <div className="text-slate-300 text-sm font-medium">
          Push to <span className={`font-mono font-bold ${QUEUE_COLORS[selectedQueue]?.split(' ')[0]}`}>{selectedQueue}</span>
        </div>
        <div className="flex gap-2">
          <input
            value={customMsg}
            onChange={(e) => setCustomMsg(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && push()}
            placeholder="Message..."
            className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
          />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-2 py-2 text-sm"
          >
            <option value="normal">Normal</option>
            <option value="high">⚡ High</option>
          </select>
          <button
            onClick={() => push()}
            disabled={pushing || !customMsg.trim()}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            {pushing ? '…' : 'LPUSH'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SAMPLE_MESSAGES[selectedQueue]?.map((msg) => (
            <button
              key={msg}
              onClick={() => push(msg)}
              className="px-2 py-1 bg-slate-900 border border-slate-700 hover:border-violet-500 text-slate-400 hover:text-white rounded text-xs transition-colors font-mono"
            >
              {msg}
            </button>
          ))}
        </div>
      </div>

      {/* Pop button + last popped */}
      <div className="flex gap-3 items-start">
        <button
          onClick={pop}
          disabled={popping || !queueData?.length}
          className="flex-1 py-3 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white rounded-xl font-semibold transition-colors text-sm"
        >
          {popping ? 'Processing…' : `LPOP from ${selectedQueue} (${queueData?.length ?? 0} pending)`}
        </button>
        <button
          onClick={clear}
          className="px-4 py-3 bg-red-950 hover:bg-red-900 text-red-400 rounded-xl text-sm transition-colors"
        >
          Clear
        </button>
      </div>

      {lastPop && (
        <div className="bg-emerald-900/30 border border-emerald-700/50 rounded-xl p-3">
          <div className="text-emerald-300 text-xs font-semibold mb-1">✓ Processed message</div>
          <div className="text-white text-sm font-mono">{lastPop.message}</div>
          <div className="text-slate-400 text-xs mt-1">
            Priority: <span className={lastPop.priority === 'high' ? 'text-amber-400' : 'text-slate-400'}>{lastPop.priority}</span>
            {' · '}Processing time: <span className="text-emerald-400">{lastPop.processingMs}ms</span>
          </div>
        </div>
      )}

      {/* Queue contents */}
      {queueData && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-700 flex justify-between items-center">
            <span className="text-slate-400 text-xs font-semibold uppercase">
              Pending ({queueData.pending.length}) — FIFO order
            </span>
            <span className="text-xs font-mono text-slate-500">LRANGE queue:{selectedQueue} 0 -1</span>
          </div>
          {queueData.pending.length === 0 ? (
            <div className="px-4 py-6 text-center text-slate-600 text-sm">Queue is empty</div>
          ) : (
            <div className="divide-y divide-slate-700/50 max-h-64 overflow-y-auto">
              {queueData.pending.map((item, i) => (
                <div key={item.id} className="px-4 py-2.5 flex items-center gap-3">
                  <span className="text-slate-600 text-xs font-mono w-4 shrink-0">{i}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm truncate">{item.message}</div>
                    <div className="text-slate-500 text-xs">{timeAgo(item.pushedAt)}</div>
                  </div>
                  {item.priority === 'high' && (
                    <span className="text-amber-400 text-xs shrink-0">⚡ high</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {queueData?.processed?.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-700 text-slate-400 text-xs font-semibold uppercase">
            Recently Processed ({queueData.processed.length})
          </div>
          <div className="divide-y divide-slate-700/50">
            {queueData.processed.slice(0, 5).map((item) => (
              <div key={item.id} className="px-4 py-2.5 flex items-center gap-3">
                <span className="text-emerald-500 text-xs">✓</span>
                <div className="flex-1 min-w-0">
                  <div className="text-slate-300 text-sm truncate">{item.message}</div>
                  <div className="text-slate-500 text-xs">{item.processingMs}ms · {timeAgo(item.processedAt)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
