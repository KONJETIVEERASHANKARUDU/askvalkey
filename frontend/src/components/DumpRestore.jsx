import { useState, useEffect } from 'react';

export default function DumpRestore() {
  const [keys, setKeys] = useState([]);
  const [selectedKey, setSelectedKey] = useState('drst:name');
  const [dumped, setDumped] = useState(null);
  const [restoreDest, setRestoreDest] = useState('drst:restored');
  const [restoreTtl, setRestoreTtl] = useState('0');
  const [replaceFlag, setReplaceFlag] = useState(false);
  const [restoreResult, setRestoreResult] = useState(null);
  const [log, setLog] = useState([]);

  async function seed() {
    await fetch('/api/dump-restore/seed', { method: 'POST' });
    loadKeys();
  }

  async function loadKeys() {
    const r = await fetch('/api/dump-restore/keys').then(r => r.json());
    setKeys(r.keys || []);
  }

  async function dumpKey() {
    const r = await fetch(`/api/dump-restore/dump?key=${selectedKey}`).then(r => r.json());
    setDumped(r);
    setLog(l => [{ cmd: r.command, res: r.dump ? `${r.dump.slice(0, 20)}… (${r.size}b)` : 'nil', ts: Date.now() }, ...l.slice(0, 7)]);
  }

  async function restoreKey() {
    if (!dumped?.dump) return;
    const r = await fetch('/api/dump-restore/restore', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        destKey: restoreDest,
        ttl: Number(restoreTtl),
        serialized: dumped.dump,
        replace: replaceFlag,
      }),
    }).then(r => r.json());
    setRestoreResult(r);
    setLog(l => [{ cmd: r.command, res: r.ok ? `"${r.value}"` : r.error, ts: Date.now() }, ...l.slice(0, 7)]);
    loadKeys();
  }

  useEffect(() => { seed(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📦 Dump & Restore</h2>
        <p className="text-slate-400 text-xs">DUMP · RESTORE — Binary serialization and deserialization of Valkey values</p>
      </div>

      {/* Key list */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="text-slate-400 text-xs font-semibold uppercase">Demo Keys</div>
          <button onClick={seed} className="text-xs bg-slate-700 hover:bg-slate-600 text-slate-300 px-3 py-1 rounded-lg">↺ Reset</button>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {keys.map(k => (
            <div key={k.key} onClick={() => setSelectedKey(k.key)}
              className={`rounded-lg border p-2.5 cursor-pointer transition-colors ${selectedKey === k.key ? 'bg-violet-900/40 border-violet-600 ring-1 ring-violet-500' : 'bg-slate-900 border-slate-700 hover:border-slate-600'}`}>
              <div className="font-mono text-xs font-bold text-violet-300">{k.key}</div>
              <div className="text-slate-300 text-xs mt-0.5 truncate">{String(k.value || '').slice(0, 40)}</div>
              {k.ttl > 0 && <div className="text-slate-500 text-xs">ttl: {k.ttl}s</div>}
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* DUMP */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-3">DUMP {selectedKey}</div>
          <button onClick={dumpKey} className="w-full bg-violet-700 hover:bg-violet-600 text-white text-xs py-2 rounded-lg mb-3">Run DUMP</button>
          {dumped && (
            <div className="bg-slate-900 rounded p-3">
              {dumped.dump ? (
                <>
                  <div className="text-emerald-300 text-xs font-semibold mb-1">Binary serialized ({dumped.size} base64 chars)</div>
                  <div className="font-mono text-xs text-slate-400 break-all leading-4">{dumped.dump.slice(0, 80)}{dumped.dump.length > 80 ? '…' : ''}</div>
                </>
              ) : (
                <div className="text-red-400 text-xs">{dumped.note}</div>
              )}
            </div>
          )}
        </div>

        {/* RESTORE */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-violet-300 font-mono text-sm font-bold mb-3">RESTORE</div>
          <div className="space-y-2 mb-3">
            <div>
              <div className="text-slate-500 text-xs mb-0.5">Destination key</div>
              <input value={restoreDest} onChange={e => setRestoreDest(e.target.value)}
                className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono" />
            </div>
            <div className="flex gap-2">
              <div className="flex-1">
                <div className="text-slate-500 text-xs mb-0.5">TTL (ms, 0=no expiry)</div>
                <input value={restoreTtl} onChange={e => setRestoreTtl(e.target.value)} type="number"
                  className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs" />
              </div>
              <div className="flex items-end">
                <button onClick={() => setReplaceFlag(!replaceFlag)}
                  className={`text-xs px-3 py-1.5 rounded-lg font-mono ${replaceFlag ? 'bg-blue-700 text-white' : 'bg-slate-700 text-slate-400 hover:text-white'}`}>
                  {replaceFlag ? '✓ REPLACE' : 'REPLACE'}
                </button>
              </div>
            </div>
          </div>
          <button onClick={restoreKey} disabled={!dumped?.dump}
            className="w-full bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white text-xs py-2 rounded-lg">
            RESTORE → {restoreDest}
          </button>
          {restoreResult && (
            <div className="mt-3 bg-slate-900 rounded p-2">
              <div className={`text-xs font-mono ${restoreResult.ok ? 'text-emerald-300' : 'text-red-400'}`}>
                {restoreResult.ok ? `✓ "${restoreResult.value}"` : `✗ ${restoreResult.error}`}
              </div>
              {restoreResult.ttl > 0 && <div className="text-slate-500 text-xs mt-0.5">ttl: {restoreResult.ttl}s</div>}
            </div>
          )}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2 truncate">→ {l.res}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
