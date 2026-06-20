import { useState, useEffect } from 'react';

const SAMPLE_CMDS = [
  ['SET', 'mykey', 'value'],
  ['MSET', 'k1', 'v1', 'k2', 'v2'],
  ['ZADD', 'myzset', '1', 'a', '2', 'b'],
  ['XREAD', 'COUNT', '10', 'STREAMS', 'mystream', '0'],
  ['EVAL', 'return 1', '0'],
];

export default function CommandDocs() {
  const [count, setCount] = useState(null);
  const [search, setSearch] = useState('');
  const [allCmds, setAllCmds] = useState([]);
  const [selected, setSelected] = useState(null);
  const [cmdInfo, setCmdInfo] = useState(null);
  const [cmdDocs, setCmdDocs] = useState(null);
  const [getkeysResult, setGetkeysResult] = useState(null);
  const [getkeysInput, setGetkeysInput] = useState('MSET k1 v1 k2 v2');
  const [log, setLog] = useState([]);

  useEffect(() => {
    fetch('/api/command-docs/count').then(r => r.json()).then(d => setCount(d.count));
    fetch('/api/command-docs/list').then(r => r.json()).then(d => setAllCmds(d.commands || []));
  }, []);

  async function loadInfo(cmd) {
    setSelected(cmd);
    const [info, docs] = await Promise.all([
      fetch(`/api/command-docs/info/${cmd}`).then(r => r.json()),
      fetch(`/api/command-docs/docs/${cmd}`).then(r => r.json()),
    ]);
    setCmdInfo(info);
    setCmdDocs(docs);
    setLog(l => [{ cmd: `COMMAND INFO ${cmd}`, result: 'loaded', ts: Date.now() }, ...l.slice(0, 5)]);
  }

  async function getKeys() {
    const parts = getkeysInput.trim().split(/\s+/);
    const r = await fetch('/api/command-docs/getkeys', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cmdline: parts }),
    }).then(r => r.json());
    setGetkeysResult(r);
    setLog(l => [{ cmd: `COMMAND GETKEYS ${getkeysInput}`, result: JSON.stringify(r.keys), ts: Date.now() }, ...l.slice(0, 5)]);
  }

  const filtered = search ? allCmds.filter(c => c.toLowerCase().includes(search.toLowerCase())) : allCmds.slice(0, 80);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📋 Command Docs</h2>
        <p className="text-slate-400 text-xs">COMMAND COUNT · COMMAND LIST · COMMAND INFO · COMMAND DOCS · COMMAND GETKEYS</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">COMMAND COUNT</div>
          <div className="text-violet-300 font-bold text-4xl">{count ?? '…'}</div>
          <div className="text-slate-500 text-xs mt-1">total commands</div>
        </div>

        {/* COMMAND GETKEYS */}
        <div className="col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs uppercase mb-2">COMMAND GETKEYS</div>
          <div className="flex gap-2 mb-2">
            <input value={getkeysInput} onChange={e => setGetkeysInput(e.target.value)}
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono"
              placeholder="SET mykey value" />
            <button onClick={getKeys} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">Get Keys</button>
          </div>
          <div className="flex gap-1 flex-wrap mb-1">
            {SAMPLE_CMDS.map(c => (
              <button key={c[0]} onClick={() => setGetkeysInput(c.join(' '))}
                className="bg-slate-700 text-slate-300 text-xs px-2 py-0.5 rounded font-mono hover:bg-slate-600">{c[0]}</button>
            ))}
          </div>
          {getkeysResult && (
            <div className="bg-slate-900 rounded p-2 text-xs">
              <span className="text-slate-400">Keys accessed: </span>
              {getkeysResult.keys?.map(k => <span key={k} className="text-emerald-300 font-mono mr-2 font-bold">{k}</span>)}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Command browser */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-3">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search commands…"
            className="w-full bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs mb-2" />
          <div className="max-h-72 overflow-y-auto">
            {filtered.map(c => (
              <div key={c} onClick={() => loadInfo(c)}
                className={`px-2 py-1 rounded cursor-pointer text-xs font-mono mb-0.5 transition-colors ${selected === c ? 'bg-violet-700 text-white' : 'text-slate-300 hover:bg-slate-700'}`}>
                {c}
              </div>
            ))}
          </div>
        </div>

        {/* Command detail */}
        <div className="col-span-2 bg-slate-800 rounded-xl border border-slate-700 p-4 min-h-48">
          {!selected && <p className="text-slate-500 text-xs">Click a command to see its info</p>}
          {selected && cmdInfo && (
            <>
              <div className="text-violet-300 font-mono font-bold text-lg mb-1">{selected.toUpperCase()}</div>
              <div className="bg-slate-900 rounded p-2 text-xs font-mono text-slate-300 overflow-auto max-h-52">
                {JSON.stringify(cmdInfo.info, null, 2)}
              </div>
            </>
          )}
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
