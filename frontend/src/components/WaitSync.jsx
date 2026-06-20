import { useState } from 'react';

export default function WaitSync() {
  const [waitResult, setWaitResult] = useState(null);
  const [replication, setReplication] = useState(null);
  const [burstResult, setBurstResult] = useState(null);
  const [loading, setLoading] = useState('');
  const [numreplicas, setNumreplicas] = useState(0);
  const [timeout, setTimeout2] = useState(100);
  const [burstCount, setBurstCount] = useState(20);

  const doWait = async () => {
    setLoading('wait');
    const r = await fetch('/api/wait/wait', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ numreplicas: Number(numreplicas), timeout: Number(timeout) }),
    });
    setWaitResult(await r.json());
    setLoading('');
  };

  const getReplication = async () => {
    setLoading('repl');
    const r = await fetch('/api/wait/replication');
    setReplication(await r.json());
    setLoading('');
  };

  const doBurst = async () => {
    setLoading('burst');
    const r = await fetch('/api/wait/burst', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ count: Number(burstCount), numreplicas: Number(numreplicas), timeout: Number(timeout) }),
    });
    setBurstResult(await r.json());
    setLoading('');
  };

  const REPL_FIELDS = ['role','connected_slaves','master_replid','master_repl_offset','repl_backlog_active','repl_backlog_size'];

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-teal-400">⏳ WAIT — Replica Sync</h2>
        <span className="text-xs text-slate-400">WAIT numreplicas timeout · INFO replication</span>
      </div>

      {/* WAIT concept */}
      <div className="bg-teal-900/30 border border-teal-700/40 rounded-xl p-4">
        <p className="text-sm text-teal-200">
          <strong>WAIT numreplicas timeout</strong> blocks until <em>numreplicas</em> replicas have acknowledged
          all write commands up to this point, or until <em>timeout</em> ms elapses.
          Returns the number of replicas that acknowledged. In standalone mode (0 replicas), returns 0 immediately.
        </p>
      </div>

      {/* Controls */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-teal-300">WAIT Controls</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-slate-400">Num Replicas</label>
            <input type="number" value={numreplicas} onChange={e=>setNumreplicas(e.target.value)} min="0"
              className="w-full mt-1 bg-slate-700 rounded px-3 py-1 text-sm"/>
            <p className="text-xs text-slate-500 mt-1">0 = don't wait, just measure current state</p>
          </div>
          <div>
            <label className="text-xs text-slate-400">Timeout (ms)</label>
            <input type="number" value={timeout} onChange={e=>setTimeout2(e.target.value)} min="0"
              className="w-full mt-1 bg-slate-700 rounded px-3 py-1 text-sm"/>
          </div>
        </div>
        <button onClick={doWait} disabled={loading==='wait'} className="px-4 py-2 bg-teal-600 hover:bg-teal-500 rounded-lg font-semibold text-sm">
          {loading==='wait' ? 'Waiting…' : `WAIT ${numreplicas} ${timeout}`}
        </button>

        {waitResult && (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Requested', value: waitResult.numreplicas, color: 'text-slate-200' },
              { label: 'Acknowledged', value: waitResult.acknowledged, color: 'text-teal-300' },
              { label: 'Elapsed', value: `${waitResult.elapsed}ms`, color: 'text-yellow-300' },
              { label: 'Timeout', value: `${waitResult.timeout}ms`, color: 'text-slate-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-700 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{String(value)}</p>
              </div>
            ))}
          </div>
        )}
        {waitResult?.note && <p className="text-xs text-teal-400">{waitResult.note}</p>}
      </div>

      {/* Write burst + WAIT */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-orange-300">Write Burst + WAIT</h3>
        <p className="text-xs text-slate-400">Pipeline N writes then call WAIT to confirm replica sync</p>
        <div className="flex gap-4 items-end">
          <div>
            <label className="text-xs text-slate-400">Write Count</label>
            <input type="number" value={burstCount} onChange={e=>setBurstCount(e.target.value)} min="1" max="100"
              className="w-24 mt-1 bg-slate-700 rounded px-2 py-1 text-sm block"/>
          </div>
          <button onClick={doBurst} disabled={loading==='burst'} className="px-4 py-2 bg-orange-600 hover:bg-orange-500 rounded-lg font-semibold text-sm">
            {loading==='burst' ? 'Running…' : `Burst ${burstCount} writes + WAIT`}
          </button>
        </div>
        {burstResult && (
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Writes', value: burstResult.writes, color: 'text-orange-300' },
              { label: 'ACKs', value: burstResult.acknowledged, color: 'text-teal-300' },
              { label: 'Elapsed', value: `${burstResult.elapsed}ms`, color: 'text-yellow-300' },
              { label: 'Replicas', value: burstResult.numreplicas, color: 'text-slate-400' },
            ].map(({ label, value, color }) => (
              <div key={label} className="bg-slate-700 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">{label}</p>
                <p className={`text-2xl font-bold ${color}`}>{String(value)}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Replication INFO */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-blue-300">INFO replication</h3>
          <button onClick={getReplication} disabled={loading==='repl'} className="px-4 py-1 bg-blue-600 hover:bg-blue-500 rounded text-sm font-semibold">
            {loading==='repl' ? '…' : 'Fetch'}
          </button>
        </div>
        {replication?.replication && (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {REPL_FIELDS.filter(f => replication.replication[f] !== undefined).map(f => (
              <div key={f} className="bg-slate-700 rounded-lg p-3">
                <p className="text-xs text-slate-400 truncate">{f}</p>
                <p className="font-mono text-sm text-blue-300 truncate mt-1">{replication.replication[f] || '—'}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
