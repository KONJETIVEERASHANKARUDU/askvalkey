import { useState, useEffect } from 'react';

export default function ClientInfo() {
  const [clients, setClients] = useState([]);
  const [clientId, setClientId] = useState(null);
  const [clientName, setClientName] = useState('');
  const [newName, setNewName] = useState('askvalkey-demo');
  const [cmdLog, setCmdLog] = useState([]);

  async function loadAll() {
    const [list, id, name] = await Promise.all([
      fetch('/api/client-info/list').then(r => r.json()),
      fetch('/api/client-info/id').then(r => r.json()),
      fetch('/api/client-info/getname').then(r => r.json()),
    ]);
    setClients(list.clients || []);
    setClientId(id.id);
    setClientName(name.name || '');
    setCmdLog([
      { cmd: 'CLIENT LIST', result: `${(list.clients || []).length} connections` },
      { cmd: 'CLIENT ID', result: String(id.id) },
      { cmd: 'CLIENT GETNAME', result: name.name || '(not set)' },
    ]);
  }

  async function setName() {
    const r = await fetch('/api/client-info/setname', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newName }),
    }).then(r => r.json());
    setClientName(r.name || '');
    setCmdLog(l => [{ cmd: `CLIENT SETNAME ${newName}`, result: `name: ${r.name}`, ts: Date.now() }, ...l.slice(0, 6)]);
  }

  useEffect(() => { loadAll(); }, []);

  const STATUS_COLORS = { online: 'text-emerald-400', idle: 'text-slate-400', blocked: 'text-red-400' };

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">👤 Client Info</h2>
        <p className="text-slate-400 text-xs">CLIENT LIST · CLIENT ID · CLIENT GETNAME · CLIENT SETNAME · CLIENT INFO</p>
      </div>

      {/* My connection */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-3">My Connection</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">CLIENT ID</div>
              <div className="text-violet-300 font-mono font-bold">{clientId ?? '…'}</div>
            </div>
            <div className="bg-slate-900 rounded p-2">
              <div className="text-slate-500 text-xs">CLIENT GETNAME</div>
              <div className="text-emerald-300 font-mono font-bold truncate">{clientName || '(unset)'}</div>
            </div>
          </div>
        </div>

        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">CLIENT SETNAME</div>
          <div className="flex gap-2 items-center">
            <input value={newName} onChange={e => setNewName(e.target.value)}
              className="flex-1 bg-slate-700 text-white border border-slate-600 rounded px-2 py-1.5 text-xs font-mono" />
            <button onClick={setName} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-3 py-1.5 rounded-lg">Set</button>
          </div>
          <div className="text-slate-500 text-xs mt-1">Name shows in CLIENT LIST — useful for debugging multi-process apps</div>
        </div>
      </div>

      {/* CLIENT LIST */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-2 bg-slate-900">
          <div className="text-slate-400 text-xs font-semibold uppercase">CLIENT LIST ({clients.length} connections)</div>
          <button onClick={loadAll} className="text-xs text-slate-500 hover:text-slate-300">↻ Refresh</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-slate-900/50">
                {['id','addr','name','cmd','age','idle','flags'].map(h => (
                  <th key={h} className="px-3 py-1.5 text-left text-slate-500 font-semibold font-mono">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {clients.map((c, i) => (
                <tr key={i} className="border-t border-slate-700/50 hover:bg-slate-700/20">
                  <td className="px-3 py-1.5 text-violet-300 font-mono">{c.id}</td>
                  <td className="px-3 py-1.5 text-slate-300 font-mono">{c.addr}</td>
                  <td className="px-3 py-1.5 text-emerald-300">{c.name || '—'}</td>
                  <td className="px-3 py-1.5 text-yellow-300 font-mono">{c.cmd}</td>
                  <td className="px-3 py-1.5 text-slate-400">{c.age}s</td>
                  <td className="px-3 py-1.5 text-slate-400">{c.idle}s</td>
                  <td className="px-3 py-1.5 text-slate-500 font-mono">{c.flags}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {cmdLog.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
