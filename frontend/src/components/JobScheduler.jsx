import { useState, useEffect } from 'react';

const JOB_TYPES = ['send_email', 'generate_report', 'process_payment', 'resize_image', 'send_notification', 'cleanup_cache', 'sync_data'];
const TYPE_COLORS = { send_email: 'blue', generate_report: 'violet', process_payment: 'emerald', resize_image: 'amber', send_notification: 'rose', cleanup_cache: 'slate', sync_data: 'cyan' };
const TYPE_ICONS = { send_email: '📧', generate_report: '📊', process_payment: '💳', resize_image: '🖼', send_notification: '🔔', cleanup_cache: '🧹', sync_data: '🔄' };

function formatDelay(ms) {
  if (ms <= 0) return 'now';
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${(ms / 60000).toFixed(1)}m`;
}

export default function JobScheduler() {
  const [jobs, setJobs] = useState({ pending: [], completed: [] });
  const [type, setType] = useState('send_email');
  const [delay, setDelay] = useState(5);
  const [payload, setPayload] = useState('{}');
  const [msg, setMsg] = useState(null);
  const [polling, setPolling] = useState(false);

  const loadJobs = async () => {
    const r = await fetch('/api/jobs/list').catch(() => null);
    if (r?.ok) setJobs(await r.json());
  };

  useEffect(() => { loadJobs(); const id = setInterval(loadJobs, 2000); return () => clearInterval(id); }, []);

  const schedule = async () => {
    let parsedPayload;
    try { parsedPayload = JSON.parse(payload); } catch { return setMsg({ type: 'err', text: 'Invalid JSON payload' }); }
    const runAt = Date.now() + delay * 1000;
    const r = await fetch('/api/jobs/schedule', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, payload: parsedPayload, runAt }),
    }).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      setMsg({ type: 'ok', text: `Job ${d.jobId} scheduled in ${delay}s` });
      await loadJobs();
    }
  };

  const poll = async () => {
    setPolling(true);
    const r = await fetch('/api/jobs/poll', { method: 'POST' }).catch(() => null);
    if (r?.ok) {
      const d = await r.json();
      setMsg({ type: 'ok', text: `Processed ${d.processed} job(s)` });
      await loadJobs();
    }
    setPolling(false);
  };

  const clear = async () => {
    await fetch('/api/jobs/clear', { method: 'DELETE' }).catch(() => {});
    await loadJobs();
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Job Scheduler</h2>
        <p className="text-slate-400 text-sm">Delayed jobs — Sorted Set <code className="text-emerald-400">score=runAt_timestamp</code> + <code className="text-emerald-400">ZRANGEBYSCORE 0 now</code></p>
      </div>

      {msg && (
        <div className={`px-4 py-2 rounded-lg text-sm flex justify-between ${msg.type === 'ok' ? 'bg-emerald-900/40 border border-emerald-700 text-emerald-300' : 'bg-red-900/40 border border-red-700 text-red-300'}`}>
          {msg.text}<button onClick={() => setMsg(null)} className="text-xs opacity-60">✕</button>
        </div>
      )}

      {/* Schedule form */}
      <div className="bg-slate-800 rounded-xl p-4 space-y-3">
        <h3 className="text-slate-300 font-semibold">Schedule a Job</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Job Type</label>
            <select value={type} onChange={(e) => setType(e.target.value)} className="w-full bg-slate-700 text-white px-3 py-2 rounded-lg text-sm outline-none">
              {JOB_TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Run in: {delay}s</label>
            <input type="range" min="2" max="60" step="1" value={delay} onChange={(e) => setDelay(parseInt(e.target.value))} className="w-full accent-violet-500 mt-2" />
          </div>
          <div>
            <label className="text-slate-400 text-xs uppercase font-semibold block mb-1">Payload (JSON)</label>
            <input value={payload} onChange={(e) => setPayload(e.target.value)} className="w-full bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none font-mono" />
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button onClick={schedule} className="bg-violet-600 hover:bg-violet-700 text-white px-4 py-2 rounded-lg text-sm font-medium">
            {TYPE_ICONS[type]} Schedule Job (+{delay}s)
          </button>
          <button onClick={poll} disabled={polling || jobs.pending.length === 0} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white px-4 py-2 rounded-lg text-sm font-medium">
            ▶ Poll for Due Jobs
          </button>
          <button onClick={clear} className="bg-slate-700 hover:bg-slate-600 text-slate-300 px-4 py-2 rounded-lg text-sm">Clear Pending</button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Pending jobs */}
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="text-slate-300 font-semibold">Pending ({jobs.pending.length})</h3>
          </div>
          <div className="divide-y divide-slate-700 max-h-64 overflow-y-auto">
            {jobs.pending.length === 0 && <div className="px-4 py-6 text-center text-slate-500 text-sm">No pending jobs</div>}
            {jobs.pending.map((j) => (
              <div key={j.id} className="px-4 py-3">
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-2">
                    <span>{TYPE_ICONS[j.type] || '⚙'}</span>
                    <span className="text-white text-sm font-medium">{j.type}</span>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded ${j.runIn <= 0 ? 'bg-red-900 text-red-300 animate-pulse' : 'bg-amber-900 text-amber-300'}`}>
                    {j.runIn <= 0 ? 'DUE NOW' : `in ${formatDelay(j.runIn)}`}
                  </span>
                </div>
                <div className="text-slate-500 text-xs mt-1 font-mono">{j.id}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Completed jobs */}
        <div className="bg-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-700">
            <h3 className="text-slate-300 font-semibold">Completed ({jobs.completed.length})</h3>
          </div>
          <div className="divide-y divide-slate-700 max-h-64 overflow-y-auto">
            {jobs.completed.length === 0 && <div className="px-4 py-6 text-center text-slate-500 text-sm">No completed jobs yet. Poll to process.</div>}
            {jobs.completed.map((j) => (
              <div key={j.id} className="px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span>{TYPE_ICONS[j.type] || '⚙'}</span>
                  <div>
                    <div className="text-white text-sm">{j.type}</div>
                    <div className="text-slate-500 text-xs">{j.completedAt ? new Date(parseInt(j.completedAt)).toLocaleTimeString() : ''}</div>
                  </div>
                </div>
                <span className="text-xs bg-emerald-900 text-emerald-300 px-2 py-0.5 rounded">✓ Done</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl p-4 font-mono text-xs text-slate-400 space-y-1">
        <div><span className="text-violet-400">Schedule:</span> ZADD jobs:pending {'{runAt_ms}'} "{'{jobId}'}"</div>
        <div><span className="text-emerald-400">Poll:</span>   ZRANGEBYSCORE jobs:pending 0 {Date.now()} LIMIT 0 10</div>
        <div><span className="text-blue-400">Process:</span>  ZREM jobs:pending "{'{jobId}'}"; ZADD jobs:completed {'{now}'} "{'{jobId}'}"</div>
      </div>
    </div>
  );
}
