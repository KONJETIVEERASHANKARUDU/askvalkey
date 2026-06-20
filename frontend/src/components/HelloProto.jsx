import { useState } from 'react';

export default function HelloProto() {
  const [helloResult, setHelloResult] = useState(null);
  const [clientInfo, setClientInfo] = useState(null);
  const [resetResult, setResetResult] = useState(null);
  const [serverCaps, setServerCaps] = useState(null);
  const [connName, setConnName] = useState('askvalkey-demo');
  const [loading, setLoading] = useState('');
  const [proto, setProto] = useState(2);

  const hello = async (v) => {
    setLoading('hello');
    const r = await fetch('/api/hello/hello', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ version: v || proto }),
    });
    setHelloResult(await r.json());
    setLoading('');
  };

  const getClientInfo = async () => {
    setLoading('client');
    const r = await fetch('/api/hello/client-info');
    setClientInfo(await r.json());
    setLoading('');
  };

  const reset = async () => {
    setLoading('reset');
    const r = await fetch('/api/hello/reset', { method: 'POST' });
    setResetResult(await r.json());
    setLoading('');
  };

  const getCaps = async () => {
    setLoading('caps');
    const r = await fetch('/api/hello/server-caps');
    setServerCaps(await r.json());
    setLoading('');
  };

  const setName = async () => {
    setLoading('name');
    await fetch('/api/hello/setname', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: connName }),
    });
    getClientInfo();
    setLoading('');
  };

  const INFO_LABELS = {
    server: 'Server', version: 'Version', proto: 'Protocol',
    id: 'Client ID', mode: 'Mode', role: 'Role'
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-violet-400">🤝 HELLO / Protocol</h2>
        <span className="text-xs text-slate-400">HELLO · RESET · CLIENT INFO · CLIENT SETNAME</span>
      </div>

      {/* Server Caps */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-violet-300">Server Capabilities</h3>
        <button onClick={getCaps} disabled={loading==='caps'} className="px-4 py-2 bg-violet-600 hover:bg-violet-500 rounded-lg font-semibold text-sm">
          {loading==='caps' ? '…' : 'HELLO (server info)'}
        </button>
        {serverCaps && (
          <div className="grid grid-cols-3 gap-3 mt-2">
            {['server','version','proto','mode','role'].map(k => (
              <div key={k} className="bg-slate-700 rounded-lg p-3 text-center">
                <p className="text-xs text-slate-400">{INFO_LABELS[k]}</p>
                <p className="font-bold text-violet-300">{String(serverCaps[k] ?? '—')}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* HELLO protocol negotiation */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-blue-300">HELLO — Protocol Negotiation</h3>
        <div className="flex gap-3 items-center">
          <label className="text-sm text-slate-400">RESP Version:</label>
          <select value={proto} onChange={e=>setProto(Number(e.target.value))} className="bg-slate-700 rounded px-3 py-1 text-sm">
            <option value={2}>RESP 2</option>
            <option value={3}>RESP 3</option>
          </select>
          <button onClick={() => hello()} disabled={loading==='hello'} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold text-sm">
            {loading==='hello' ? 'Negotiating…' : `HELLO ${proto}`}
          </button>
        </div>

        {helloResult?.info && (
          <div className="space-y-2">
            <p className="text-xs text-slate-400">Response from HELLO {helloResult.proto}:</p>
            <div className="bg-slate-900 rounded-lg p-3 font-mono text-xs space-y-1">
              {Object.entries(helloResult.info).map(([k, v]) => (
                <div key={k} className="flex gap-4">
                  <span className="text-blue-400 w-16">{k}</span>
                  <span className="text-slate-200">{JSON.stringify(v)}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-slate-500">
              {helloResult.proto === 3
                ? '⚡ RESP3: Maps, doubles, booleans, verbatim strings, big numbers'
                : '📋 RESP2: Classic protocol — arrays and bulk strings'}
            </p>
          </div>
        )}
      </div>

      {/* CLIENT INFO + SETNAME */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-green-300">CLIENT INFO</h3>
          <button onClick={getClientInfo} disabled={loading==='client'} className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-semibold text-sm">
            {loading==='client' ? '…' : 'CLIENT INFO'}
          </button>
          {clientInfo?.info && (
            <div className="bg-slate-900 rounded-lg p-3 font-mono text-xs space-y-1 max-h-48 overflow-y-auto">
              {Object.entries(clientInfo.info).slice(0, 20).map(([k, v]) => (
                <div key={k} className="flex gap-3">
                  <span className="text-green-400 w-20 shrink-0">{k}</span>
                  <span className="text-slate-300 truncate">{v}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
          <h3 className="font-semibold text-yellow-300">CLIENT SETNAME + RESET</h3>
          <div className="flex gap-2">
            <input value={connName} onChange={e=>setConnName(e.target.value)} className="flex-1 bg-slate-700 rounded px-2 py-1 text-sm font-mono"/>
            <button onClick={setName} disabled={loading==='name'} className="px-3 py-1 bg-yellow-600 hover:bg-yellow-500 rounded text-sm font-semibold">
              SETNAME
            </button>
          </div>
          <button onClick={reset} disabled={loading==='reset'} className="w-full px-4 py-2 bg-red-700 hover:bg-red-600 rounded-lg font-semibold text-sm">
            {loading==='reset' ? '…' : '🔄 RESET (soft connection reset)'}
          </button>
          {resetResult && (
            <div className="bg-slate-900 rounded p-2 text-xs text-slate-300">
              RESET → <span className="text-green-400">{String(resetResult.result)}</span>
            </div>
          )}
          <p className="text-xs text-slate-500">RESET clears WATCH, Multi/Exec, PubSub state and returns to RESP2</p>
        </div>
      </div>
    </div>
  );
}
