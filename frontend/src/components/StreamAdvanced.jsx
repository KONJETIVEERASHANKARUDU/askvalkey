import { useState, useEffect } from 'react';

export default function StreamAdvanced() {
  const [streamInfo, setStreamInfo] = useState(null);
  const [groups, setGroups] = useState([]);
  const [consumers, setConsumers] = useState([]);
  const [entries, setEntries] = useState([]);
  const [claimConsumer, setClaimConsumer] = useState('worker-0');
  const [trimMaxlen, setTrimMaxlen] = useState(20);
  const [log, setLog] = useState([]);

  async function loadAll() {
    const [si, sg, sc, se] = await Promise.all([
      fetch('/api/stream-advanced/xinfo-stream').then(r => r.json()),
      fetch('/api/stream-advanced/xinfo-groups').then(r => r.json()),
      fetch('/api/stream-advanced/xinfo-consumers').then(r => r.json()),
      fetch('/api/stream-advanced/entries').then(r => r.json()),
    ]);
    setStreamInfo(si.info);
    setGroups(sg.groups || []);
    setConsumers(sc.consumers || []);
    setEntries(se.entries || []);
  }

  async function seed() {
    await fetch('/api/stream-advanced/seed', { method: 'POST' });
    loadAll();
  }

  async function xtrim() {
    const r = await fetch('/api/stream-advanced/xtrim', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ maxlen: Number(trimMaxlen) }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: `${r.trimmed} entries removed`, ts: Date.now() }, ...l.slice(0, 6)]);
    loadAll();
  }

  async function xautoclaim() {
    const r = await fetch('/api/stream-advanced/xautoclaim', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ consumer: claimConsumer }),
    }).then(r => r.json());
    setLog(l => [{ cmd: r.command, result: `${r.claimed?.length ?? 0} claimed`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  useEffect(() => { seed(); }, []);

  const infoFields = streamInfo ? [
    { label: 'Length', val: streamInfo.length },
    { label: 'Groups', val: streamInfo.groups },
    { label: 'Last ID', val: streamInfo['last-generated-id'] },
    { label: 'Radix Nodes', val: streamInfo['radix-tree-nodes'] },
  ] : [];

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🌊 Stream Advanced</h2>
        <p className="text-slate-400 text-xs">XAUTOCLAIM · XTRIM · XINFO STREAM · XINFO GROUPS · XINFO CONSUMERS — Stream introspection</p>
      </div>

      <div className="flex gap-2">
        <button onClick={seed} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">🌱 Reseed</button>
        <button onClick={loadAll} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">↻ Refresh</button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* XINFO STREAM */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">XINFO STREAM</div>
          {infoFields.map(f => (
            <div key={f.label} className="flex justify-between mb-1.5">
              <span className="text-slate-400 text-xs">{f.label}</span>
              <span className="text-violet-300 text-xs font-mono font-bold">{String(f.val ?? '–')}</span>
            </div>
          ))}
        </div>

        {/* XINFO GROUPS */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">XINFO GROUPS</div>
          {groups.map((g, i) => (
            <div key={i} className="bg-slate-900 rounded p-2 mb-1.5 text-xs">
              <div className="text-blue-300 font-mono font-bold">{g.name}</div>
              <div className="grid grid-cols-2 gap-x-3 mt-1">
                <span className="text-slate-400">pending: <b className="text-white">{g['pel-count'] ?? g.pending ?? 0}</b></span>
                <span className="text-slate-400">consumers: <b className="text-white">{g.consumers ?? 0}</b></span>
                <span className="text-slate-400 col-span-2 truncate">last-id: <b className="text-white font-mono">{g['last-delivered-id'] ?? '–'}</b></span>
              </div>
            </div>
          ))}
        </div>

        {/* XINFO CONSUMERS */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">XINFO CONSUMERS</div>
          {consumers.map((c, i) => (
            <div key={i} className="bg-slate-900 rounded p-2 mb-1.5 text-xs">
              <div className="text-emerald-300 font-mono font-bold">{c.name}</div>
              <div className="grid grid-cols-2 gap-1 mt-0.5">
                <span className="text-slate-400">pending: <b className="text-white">{c['pel-count'] ?? c.pending ?? 0}</b></span>
                <span className="text-slate-400">idle: <b className="text-white">{c.idle ?? 0}ms</b></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* XTRIM */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">XTRIM MAXLEN</div>
          <div className="flex gap-2 items-center">
            <input value={trimMaxlen} onChange={e => setTrimMaxlen(e.target.value)} type="number"
              className="w-24 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={xtrim} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">Trim</button>
          </div>
          <div className="text-slate-500 text-xs mt-2">Trims the stream to at most N entries by removing oldest first.</div>
        </div>

        {/* XAUTOCLAIM */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-1">XAUTOCLAIM</div>
          <div className="flex gap-2 items-center mb-2">
            <input value={claimConsumer} onChange={e => setClaimConsumer(e.target.value)}
              placeholder="consumer name"
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
            <button onClick={xautoclaim} className="bg-orange-700 hover:bg-orange-600 text-white text-xs px-3 py-1.5 rounded-lg">Autoclaim</button>
          </div>
          <div className="text-slate-500 text-xs">Reassigns idle/stalled pending messages to the named consumer.</div>
        </div>
      </div>

      {/* Recent entries */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Recent Entries (last 20)</div>
        <div className="max-h-40 overflow-y-auto space-y-1">
          {entries.map((e, i) => (
            <div key={i} className="flex items-start gap-3 bg-slate-900 rounded px-2 py-1.5">
              <span className="text-slate-500 text-xs font-mono w-36 shrink-0">{e.id}</span>
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(e.data || {}).map(([k, v]) => (
                  <span key={k} className="text-xs">
                    <span className="text-slate-400">{k}:</span>
                    <span className="text-slate-200 font-mono ml-1">{String(v)}</span>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
