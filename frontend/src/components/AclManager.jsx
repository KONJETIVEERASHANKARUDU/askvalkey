import { useState, useEffect } from 'react';

export default function AclManager() {
  const [whoami, setWhoami] = useState('');
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [catCommands, setCatCommands] = useState([]);
  const [clientId, setClientId] = useState(null);
  const [cmdLog, setCmdLog] = useState([]);

  async function loadAll() {
    const [w, l, c, id] = await Promise.all([
      fetch('/api/acl/whoami').then(r => r.json()),
      fetch('/api/acl/list').then(r => r.json()),
      fetch('/api/acl/cat').then(r => r.json()),
      fetch('/api/acl/id').then(r => r.json()).catch(() => null),
    ]);
    setWhoami(w.user || '');
    setUsers(l.users || []);
    setCategories(c.categories || []);
    if (id) setClientId(id.id);
    setCmdLog([
      { cmd: 'ACL WHOAMI', result: w.user },
      { cmd: 'ACL LIST', result: `${(l.users || []).length} users` },
      { cmd: 'ACL CAT', result: `${(c.categories || []).length} categories` },
    ]);
  }

  async function loadCatCommands(cat) {
    setSelectedCat(cat);
    const r = await fetch(`/api/acl/cat/${cat}`).then(r => r.json());
    setCatCommands(r.commands || []);
    setCmdLog(l => [{ cmd: `ACL CAT ${cat}`, result: `${(r.commands || []).length} commands`, ts: Date.now() }, ...l.slice(0, 5)]);
  }

  useEffect(() => { loadAll(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔐 ACL Manager</h2>
        <p className="text-slate-400 text-xs">ACL WHOAMI · ACL LIST · ACL CAT · ACL GETUSER · CLIENT ID — Access Control Lists</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Whoami */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">ACL WHOAMI</div>
          <div className="text-3xl mb-1">👤</div>
          <div className="text-violet-300 font-bold text-lg font-mono">{whoami || '…'}</div>
          <div className="text-slate-500 text-xs mt-1">current user</div>
        </div>

        {/* Client ID */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">CLIENT ID</div>
          <div className="text-3xl mb-1">🔗</div>
          <div className="text-emerald-300 font-bold text-lg font-mono">{clientId ?? '…'}</div>
          <div className="text-slate-500 text-xs mt-1">connection id</div>
        </div>

        {/* Stats */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Users</div>
          <div className="text-3xl mb-1">👥</div>
          <div className="text-blue-300 font-bold text-lg">{users.length}</div>
          <div className="text-slate-500 text-xs mt-1">ACL users defined</div>
        </div>
      </div>

      {/* ACL LIST */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">ACL LIST</div>
        {users.map((u, i) => (
          <div key={i} className="bg-slate-900 rounded p-2 mb-1.5 font-mono text-xs text-slate-300 break-all">{u}</div>
        ))}
      </div>

      {/* ACL CAT */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">ACL CAT — Click to expand</div>
        <div className="flex flex-wrap gap-1.5 mb-3">
          {categories.map(cat => (
            <button key={cat} onClick={() => loadCatCommands(cat)}
              className={`text-xs px-2 py-1 rounded font-mono transition-colors ${selectedCat === cat ? 'bg-violet-700 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {cat}
            </button>
          ))}
        </div>
        {selectedCat && (
          <div>
            <div className="text-slate-400 text-xs mb-1">Commands in <span className="text-violet-300 font-mono">{selectedCat}</span> ({catCommands.length})</div>
            <div className="flex flex-wrap gap-1">
              {catCommands.map(c => (
                <span key={c} className="bg-slate-900 text-emerald-300 font-mono text-xs px-1.5 py-0.5 rounded">{c}</span>
              ))}
            </div>
          </div>
        )}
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
