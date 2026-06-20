import { useState, useEffect } from 'react';

const QUEUE_COLORS = { urgent: 'bg-red-900/40 border-red-700/50 text-red-300', normal: 'bg-yellow-900/40 border-yellow-700/50 text-yellow-300', low: 'bg-slate-700/40 border-slate-600 text-slate-300' };

export default function BlockingOps() {
  const [queues, setQueues] = useState({ urgent: [], normal: [], low: [] });
  const [priorityQueue, setPriorityQueue] = useState([]);
  const [log, setLog] = useState([]);
  const [seeded, setSeeded] = useState(false);

  async function loadQueues() {
    const r = await fetch('/api/blocking/queues').then(r => r.json());
    setQueues(r.queues || {});
    // Parse priority queue pairs
    const pq = r.priorityQueue || [];
    const pairs = [];
    for (let i = 0; i < pq.length - 1; i += 2) pairs.push({ member: pq[i], score: pq[i + 1] });
    setPriorityQueue(pairs.reverse()); // highest score first
  }

  async function seed() {
    await fetch('/api/blocking/seed', { method: 'POST' });
    setSeeded(true);
    loadQueues();
  }

  async function blpop(queueNames) {
    const r = await fetch('/api/blocking/blpop', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queues: queueNames.map(q => `blk:queue:${q}`), timeout: 1 }),
    }).then(r => r.json());
    const from = r.queue?.replace('blk:queue:', '') || '(timeout)';
    setLog(l => [{ cmd: r.command, result: r.value ? `[${from}] ${r.value}` : r.note, ts: Date.now() }, ...l.slice(0, 8)]);
    loadQueues();
  }

  async function brpop(queue) {
    const r = await fetch('/api/blocking/brpop', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queue: `blk:queue:${queue}`, timeout: 1 }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.value || r.note, ts: Date.now() }, ...l.slice(0, 8)]);
    loadQueues();
  }

  async function bzpopmin() {
    const r = await fetch('/api/blocking/bzpopmin', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: 'blk:priority:queue', timeout: 1 }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.member ? `${r.member} (score:${r.score})` : r.note, ts: Date.now() }, ...l.slice(0, 8)]);
    loadQueues();
  }

  async function lmove() {
    const r = await fetch('/api/blocking/lmove', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ source: 'blk:queue:low', dest: 'blk:queue:urgent' }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: r.moved ?? 'nil', ts: Date.now() }, ...l.slice(0, 8)]);
    loadQueues();
  }

  useEffect(() => { seed(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">⏸ Blocking Ops</h2>
        <p className="text-slate-400 text-xs">BLPOP · BRPOP · BZPOPMIN · LMOVE · BZPOPMAX — Priority queues &amp; blocking pop</p>
      </div>

      {/* Queue visualization */}
      <div className="grid grid-cols-3 gap-3">
        {['urgent', 'normal', 'low'].map(q => (
          <div key={q} className={`rounded-xl border p-3 ${QUEUE_COLORS[q]}`}>
            <div className="font-semibold text-sm capitalize mb-2">{q} ({queues[q]?.length || 0})</div>
            <div className="space-y-1 min-h-12">
              {(queues[q] || []).map((item, i) => (
                <div key={i} className="bg-slate-900/60 rounded px-2 py-0.5 text-xs font-mono">{item}</div>
              ))}
              {!queues[q]?.length && <div className="text-xs opacity-40 italic">empty</div>}
            </div>
          </div>
        ))}
      </div>

      {/* Priority queue */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Priority Queue (Sorted Set) — BZPOPMIN pops lowest score</div>
        <div className="flex gap-2 flex-wrap">
          {priorityQueue.map(({ member, score }) => (
            <div key={member} className="bg-slate-900 rounded px-3 py-1.5 text-xs">
              <span className="text-yellow-300 font-mono font-bold">{score}</span>
              <span className="text-slate-400 mx-1">→</span>
              <span className="text-slate-200">{member}</span>
            </div>
          ))}
          {!priorityQueue.length && <span className="text-slate-500 text-xs">empty — reseed to refill</span>}
        </div>
      </div>

      {/* Actions */}
      <div className="grid grid-cols-2 gap-3">
        {[
          { label: 'BLPOP urgent,normal,low', desc: 'Block until item in first non-empty queue', action: () => blpop(['urgent','normal','low']), color: 'bg-red-800/50 hover:bg-red-700/70 text-red-200' },
          { label: 'BRPOP normal', desc: 'Block pop from right of queue', action: () => brpop('normal'), color: 'bg-yellow-800/50 hover:bg-yellow-700/70 text-yellow-200' },
          { label: 'BZPOPMIN priority', desc: 'Pop lowest-score job atomically', action: bzpopmin, color: 'bg-blue-800/50 hover:bg-blue-700/70 text-blue-200' },
          { label: 'LMOVE low → urgent', desc: 'Escalate task: atomically move between queues', action: lmove, color: 'bg-violet-800/50 hover:bg-violet-700/70 text-violet-200' },
        ].map(btn => (
          <button key={btn.label} onClick={btn.action}
            className={`${btn.color} rounded-xl p-3 text-left border border-white/5 transition-colors`}>
            <div className="font-mono text-xs font-bold mb-1">{btn.label}</div>
            <div className="text-xs opacity-70">{btn.desc}</div>
          </button>
        ))}
      </div>

      <div className="flex gap-2">
        <button onClick={seed} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-4 py-1.5 rounded-lg">🌱 Reseed Queues</button>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.length === 0 && <p className="text-slate-500 text-xs">Click an operation above…</p>}
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300 truncate">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
