import { useState } from 'react';

export default function CommandInspect() {
  const [cmdCount, setCmdCount] = useState(null);
  const [cmdList, setCmdList] = useState([]);
  const [cmdDocs, setCmdDocs] = useState(null);
  const [cmdInfo, setCmdInfo] = useState(null);
  const [keysResult, setKeysResult] = useState(null);
  const [latency, setLatency] = useState([]);
  const [debugResult, setDebugResult] = useState(null);
  const [docsInput, setDocsInput] = useState('GET SET HSET ZADD XADD');
  const [infoInput, setInfoInput] = useState('GET SET HSET');
  const [keysInput, setKeysInput] = useState('MSET key1 val1 key2 val2');
  const [filterCmd, setFilterCmd] = useState('');
  const [loading, setLoading] = useState('');
  const [sleepSecs, setSleepSecs] = useState(0.1);

  const getCount = async () => {
    const r = await fetch('/api/command-inspect/count');
    const d = await r.json();
    setCmdCount(d.commandCount);
  };

  const getList = async () => {
    setLoading('list');
    const r = await fetch('/api/command-inspect/list');
    const d = await r.json();
    if (d.commands) setCmdList(d.commands);
    setCmdCount(d.total);
    setLoading('');
  };

  const getDocs = async () => {
    setLoading('docs');
    const commands = docsInput.split(/[\s,]+/).filter(Boolean).map(c => c.toUpperCase());
    const r = await fetch('/api/command-inspect/docs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commands }),
    });
    setCmdDocs(await r.json());
    setLoading('');
  };

  const getInfo = async () => {
    setLoading('info');
    const commands = infoInput.split(/[\s,]+/).filter(Boolean).map(c => c.toUpperCase());
    const r = await fetch('/api/command-inspect/info', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ commands }),
    });
    setCmdInfo(await r.json());
    setLoading('');
  };

  const getKeys = async () => {
    setLoading('keys');
    const cmd = keysInput.split(/\s+/).filter(Boolean);
    const r = await fetch('/api/command-inspect/getkeys', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmd }),
    });
    setKeysResult(await r.json());
    setLoading('');
  };

  const getLatency = async () => {
    const r = await fetch('/api/command-inspect/latency');
    const d = await r.json();
    if (d.events) setLatency(d.events);
  };

  const debugSleep = async () => {
    setLoading('sleep');
    const r = await fetch('/api/command-inspect/debug-sleep', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ seconds: Number(sleepSecs) }),
    });
    setDebugResult(await r.json());
    await getLatency();
    setLoading('');
  };

  const filtered = filterCmd ? cmdList.filter(c => c.includes(filterCmd.toLowerCase())) : cmdList;

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-rose-400">🔎 Command Inspector</h2>
        <span className="text-xs text-slate-400">COMMAND COUNT · DOCS · INFO · GETKEYS · DEBUG SLEEP</span>
      </div>

      {/* Command count + list */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <div className="flex gap-3 items-center flex-wrap">
          <button onClick={getCount} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 rounded-lg font-semibold text-sm">
            COMMAND COUNT
          </button>
          <button onClick={getList} disabled={loading==='list'} className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg font-semibold text-sm">
            {loading==='list' ? '…' : 'COMMAND LIST (all)'}
          </button>
          {cmdCount !== null && <span className="text-rose-300 font-bold text-xl">{cmdCount} commands</span>}
        </div>
        {cmdList.length > 0 && (
          <div>
            <input value={filterCmd} onChange={e=>setFilterCmd(e.target.value)} placeholder="filter commands…"
              className="w-full mb-2 bg-slate-700 rounded px-3 py-1 text-sm"/>
            <div className="flex flex-wrap gap-1 max-h-32 overflow-y-auto">
              {filtered.map(c => (
                <span key={c} className="px-2 py-0.5 bg-slate-700 rounded text-xs font-mono text-rose-300 cursor-pointer hover:bg-slate-600"
                  onClick={() => setInfoInput(c)}>
                  {c}
                </span>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-1">{filtered.length} shown · click to inspect</p>
          </div>
        )}
      </div>

      {/* COMMAND DOCS */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-blue-300">COMMAND DOCS</h3>
        <div className="flex gap-2">
          <input value={docsInput} onChange={e=>setDocsInput(e.target.value)} className="flex-1 bg-slate-700 rounded px-3 py-1 text-sm font-mono"/>
          <button onClick={getDocs} disabled={loading==='docs'} className="px-4 py-1 bg-blue-600 hover:bg-blue-500 rounded text-sm font-semibold">
            {loading==='docs' ? '…' : 'DOCS'}
          </button>
        </div>
        {cmdDocs?.docs && (
          <div className="space-y-2">
            {Object.entries(cmdDocs.docs).map(([name, doc]) => (
              <div key={name} className="bg-slate-700 rounded-lg p-3">
                <p className="font-semibold text-blue-300 uppercase">{name}</p>
                <p className="text-xs text-slate-300 mt-1">{doc.summary || 'No summary'}</p>
                <div className="flex gap-3 mt-1 text-xs text-slate-500">
                  {doc.since && <span>since {doc.since}</span>}
                  {doc.group && <span>group: {doc.group}</span>}
                  {doc.complexity && <span>{doc.complexity}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* COMMAND INFO + GETKEYS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-green-300">COMMAND INFO</h3>
          <div className="flex gap-2">
            <input value={infoInput} onChange={e=>setInfoInput(e.target.value)} className="flex-1 bg-slate-700 rounded px-2 py-1 text-sm font-mono"/>
            <button onClick={getInfo} disabled={loading==='info'} className="px-3 py-1 bg-green-600 hover:bg-green-500 rounded text-sm font-semibold">
              {loading==='info' ? '…' : 'INFO'}
            </button>
          </div>
          {cmdInfo?.info && (
            <div className="space-y-2">
              {cmdInfo.info.map(cmd => (
                <div key={cmd.name} className="bg-slate-700 rounded p-2">
                  <p className="font-mono font-semibold text-green-300 uppercase">{cmd.name}</p>
                  <div className="text-xs text-slate-400 mt-1 space-y-0.5">
                    <p>arity: <span className="text-slate-200">{cmd.arity}</span></p>
                    <p>flags: <span className="text-yellow-300">{Array.isArray(cmd.flags) ? cmd.flags.join(', ') : cmd.flags}</span></p>
                    <p>keys: first={cmd.firstKey} last={cmd.lastKey} step={cmd.step}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-yellow-300">COMMAND GETKEYS</h3>
          <p className="text-xs text-slate-400">Extract keys a command will access</p>
          <div className="flex gap-2">
            <input value={keysInput} onChange={e=>setKeysInput(e.target.value)} className="flex-1 bg-slate-700 rounded px-2 py-1 text-sm font-mono"/>
            <button onClick={getKeys} disabled={loading==='keys'} className="px-3 py-1 bg-yellow-600 hover:bg-yellow-500 rounded text-sm font-semibold">
              {loading==='keys' ? '…' : 'GETKEYS'}
            </button>
          </div>
          {keysResult?.keys && (
            <div>
              <p className="text-xs text-slate-400 mb-1">Keys accessed:</p>
              <div className="flex flex-wrap gap-2">
                {keysResult.keys.map((k, i) => (
                  <span key={i} className="px-3 py-1 bg-yellow-900/40 text-yellow-300 rounded font-mono text-sm">{k}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* DEBUG SLEEP + LATENCY */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-orange-300">DEBUG SLEEP + Latency</h3>
        <div className="flex gap-4 items-end flex-wrap">
          <div>
            <label className="text-xs text-slate-400">Sleep (seconds)</label>
            <input type="number" step="0.05" value={sleepSecs} onChange={e=>setSleepSecs(e.target.value)} className="w-24 mt-1 bg-slate-700 rounded px-2 py-1 text-sm block"/>
          </div>
          <button onClick={debugSleep} disabled={loading==='sleep'} className="px-4 py-2 bg-orange-700 hover:bg-orange-600 rounded-lg font-semibold text-sm">
            {loading==='sleep' ? 'Sleeping…' : `DEBUG SLEEP ${sleepSecs}s`}
          </button>
          <button onClick={getLatency} className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg text-sm font-semibold">
            LATENCY LATEST
          </button>
        </div>
        {latency.length > 0 && (
          <div className="space-y-2">
            {latency.map((e, i) => (
              <div key={i} className="flex items-center gap-3 bg-slate-700 rounded-lg p-3">
                <span className="font-mono text-xs text-orange-300 w-32 truncate">{e.event}</span>
                <div className="flex-1 bg-slate-600 rounded-full h-2">
                  <div className="bg-orange-500 h-2 rounded-full" style={{ width: `${Math.min(100, e.latency / 10)}%` }} />
                </div>
                <span className="text-orange-300 font-bold text-sm w-16 text-right">{e.latency}ms</span>
              </div>
            ))}
          </div>
        )}
        {latency.length === 0 && <p className="text-xs text-slate-500">Run DEBUG SLEEP to populate latency events</p>}
      </div>
    </div>
  );
}
