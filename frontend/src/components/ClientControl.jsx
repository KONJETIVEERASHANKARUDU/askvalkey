import { useState } from 'react';

export default function ClientControl() {
  const [clientList, setClientList] = useState([]);
  const [clientInfo, setClientInfo] = useState(null);
  const [clientId, setClientId] = useState(null);
  const [results, setResults] = useState({});
  const [connName, setConnName] = useState('askvalkey-ui');
  const [loading, setLoading] = useState('');
  const [pauseMs, setPauseMs] = useState(500);
  const [pauseMode, setPauseMode] = useState('WRITE');

  const fetchList = async () => {
    setLoading('list');
    const r = await fetch('/api/client/list');
    const d = await r.json();
    if (d.clients) setClientList(d.clients);
    setLoading('');
  };

  const fetchInfo = async () => {
    setLoading('info');
    const r = await fetch('/api/client/info');
    setClientInfo(await r.json());
    setLoading('');
  };

  const fetchId = async () => {
    const r = await fetch('/api/client/id');
    const d = await r.json();
    setClientId(d.clientId);
  };

  const setName = async () => {
    setLoading('name');
    const r = await fetch('/api/client/setname', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: connName }),
    });
    const d = await r.json();
    setResults(prev => ({ ...prev, name: d }));
    setLoading('');
  };

  const pause = async () => {
    setLoading('pause');
    const r = await fetch('/api/client/pause', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ timeout: Number(pauseMs), mode: pauseMode }),
    });
    const dp = await r.json();
    setResults(prev => ({ ...prev, pause: dp }));
    setLoading('');
    setTimeout(() => setResults(prev => ({ ...prev, pause: null })), 3000);
  };

  const unpause = async () => {
    const r = await fetch('/api/client/unpause', { method: 'POST' });
    const d = await r.json();
    setResults(prev => ({ ...prev, unpause: d }));
  };

  const toggleNoEvict = async (on) => {
    const r = await fetch('/api/client/no-evict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on }),
    });
    const dne = await r.json();
    setResults(prev => ({ ...prev, noevict: dne }));
  };

  const toggleNoTouch = async (on) => {
    const r = await fetch('/api/client/no-touch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ on }),
    });
    const dnt = await r.json();
    setResults(prev => ({ ...prev, notouch: dnt }));
  };

  const FLAG_DESCRIPTIONS = {
    S: 'slave (replica)', M: 'master', x: 'MULTI', b: 'blocked', t: 'tracking',
    R: 'replica monitor', O: 'MONITOR', A: 'close ASAP', D: 'dirty cas',
    c: 'close after reply', d: 'dirty', P: 'pubsub',
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-sky-400">🔌 CLIENT Control</h2>
        <span className="text-xs text-slate-400">CLIENT LIST · PAUSE · UNPAUSE · NO-EVICT · NO-TOUCH · SETNAME</span>
      </div>

      {/* CLIENT ID + INFO + SETNAME */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-sky-300">CLIENT ID</h3>
          <button onClick={fetchId} className="px-4 py-2 bg-sky-600 hover:bg-sky-500 rounded-lg text-sm font-semibold w-full">
            CLIENT ID
          </button>
          {clientId !== null && (
            <div className="bg-slate-700 rounded-lg p-3 text-center">
              <p className="text-xs text-slate-400">Connection ID</p>
              <p className="text-3xl font-bold text-sky-300">{clientId}</p>
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-green-300">CLIENT SETNAME</h3>
          <div className="flex gap-2">
            <input value={connName} onChange={e=>setConnName(e.target.value)} className="flex-1 bg-slate-700 rounded px-2 py-1 text-sm font-mono"/>
            <button onClick={setName} disabled={loading==='name'} className="px-3 py-1 bg-green-600 hover:bg-green-500 rounded text-sm font-semibold">SET</button>
          </div>
          {results.name && (
            <p className="text-xs text-green-400">Name set: {results.name.got}</p>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-yellow-300">CLIENT INFO</h3>
          <button onClick={fetchInfo} disabled={loading==='info'} className="px-4 py-2 bg-yellow-600 hover:bg-yellow-500 rounded-lg text-sm font-semibold w-full">
            CLIENT INFO
          </button>
          {clientInfo?.info && (
            <div className="bg-slate-900 rounded p-2 text-xs space-y-0.5 max-h-32 overflow-y-auto">
              {['id','name','flags','cmd','age','idle'].map(k => clientInfo.info[k] !== undefined && (
                <div key={k} className="flex gap-2">
                  <span className="text-yellow-400 w-10">{k}</span>
                  <span className="text-slate-300">{clientInfo.info[k]}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* PAUSE / UNPAUSE */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-red-300">CLIENT PAUSE / UNPAUSE</h3>
        <p className="text-xs text-slate-400">Pause accepts commands for ms. Useful during switchover, config changes.</p>
        <div className="flex gap-4 items-end flex-wrap">
          <div>
            <label className="text-xs text-slate-400">Timeout (ms)</label>
            <input type="number" value={pauseMs} onChange={e=>setPauseMs(e.target.value)} className="w-24 mt-1 bg-slate-700 rounded px-2 py-1 text-sm block"/>
          </div>
          <div>
            <label className="text-xs text-slate-400">Mode</label>
            <div className="flex gap-2 mt-1">
              {['WRITE','ALL'].map(m => (
                <button key={m} onClick={() => setPauseMode(m)}
                  className={`px-3 py-1 rounded text-sm ${pauseMode===m ? 'bg-red-600' : 'bg-slate-700 hover:bg-slate-600'}`}>{m}</button>
              ))}
            </div>
          </div>
          <button onClick={pause} disabled={loading==='pause'} className="px-4 py-2 bg-red-700 hover:bg-red-600 rounded-lg font-semibold text-sm">
            {loading==='pause' ? 'Pausing…' : `PAUSE ${pauseMs}ms`}
          </button>
          <button onClick={unpause} className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg font-semibold text-sm">
            UNPAUSE
          </button>
        </div>
        {results.pause && <p className="text-xs text-red-400">Paused for {results.pause.timeout}ms ({results.pause.mode})</p>}
        {results.unpause && <p className="text-xs text-green-400">Unpaused: {String(results.unpause.result)}</p>}
      </div>

      {/* NO-EVICT + NO-TOUCH */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-purple-300">CLIENT NO-EVICT</h3>
          <p className="text-xs text-slate-400">Protect this connection from client eviction under memory pressure</p>
          <div className="flex gap-2">
            <button onClick={() => toggleNoEvict(true)} className="flex-1 px-3 py-2 bg-purple-700 hover:bg-purple-600 rounded text-sm font-semibold">ON</button>
            <button onClick={() => toggleNoEvict(false)} className="flex-1 px-3 py-2 bg-slate-600 hover:bg-slate-500 rounded text-sm font-semibold">OFF</button>
          </div>
          {results.noevict && <p className="text-xs text-purple-400">NO-EVICT {results.noevict.noEvict ? 'ON' : 'OFF'}: {String(results.noevict.result)}</p>}
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-orange-300">CLIENT NO-TOUCH</h3>
          <p className="text-xs text-slate-400">Prevent this client's key accesses from updating LRU/LFU counters</p>
          <div className="flex gap-2">
            <button onClick={() => toggleNoTouch(true)} className="flex-1 px-3 py-2 bg-orange-700 hover:bg-orange-600 rounded text-sm font-semibold">ON</button>
            <button onClick={() => toggleNoTouch(false)} className="flex-1 px-3 py-2 bg-slate-600 hover:bg-slate-500 rounded text-sm font-semibold">OFF</button>
          </div>
          {results.notouch && <p className="text-xs text-orange-400">NO-TOUCH {results.notouch.noTouch ? 'ON' : 'OFF'}: {String(results.notouch.result)}</p>}
        </div>
      </div>

      {/* CLIENT LIST */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-cyan-300">CLIENT LIST</h3>
          <button onClick={fetchList} disabled={loading==='list'} className="px-4 py-1 bg-cyan-600 hover:bg-cyan-500 rounded text-sm font-semibold">
            {loading==='list' ? '…' : 'Refresh'}
          </button>
        </div>
        {clientList.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-slate-400 border-b border-slate-700 text-left">
                  {['id','addr','name','cmd','age','idle','flags'].map(h => (
                    <th key={h} className="pb-2 pr-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/50">
                {clientList.slice(0, 10).map((c, i) => (
                  <tr key={i} className="hover:bg-slate-700/30">
                    <td className="py-1 pr-3 text-cyan-300">{c.id}</td>
                    <td className="py-1 pr-3 text-slate-400 truncate max-w-32">{c.addr}</td>
                    <td className="py-1 pr-3 text-green-300">{c.name || '—'}</td>
                    <td className="py-1 pr-3 text-yellow-300">{c.cmd}</td>
                    <td className="py-1 pr-3">{c.age}</td>
                    <td className="py-1 pr-3">{c.idle}</td>
                    <td className="py-1 text-orange-300">{c.flags}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
