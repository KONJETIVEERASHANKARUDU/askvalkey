import { useState, useEffect } from 'react';

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function formatTTL(s) {
  if (s < 0) return '∞';
  if (s < 60) return `${s}s`;
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return `${Math.floor(s / 3600)}h`;
}

export default function UrlShortener() {
  const [url, setUrl] = useState('');
  const [alias, setAlias] = useState('');
  const [ttl, setTtl] = useState(24);
  const [result, setResult] = useState(null);
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState('');

  const fetchList = async () => {
    const res = await fetch('/api/urlshorten/list');
    setList(await res.json());
  };

  useEffect(() => { fetchList(); }, []);

  const create = async () => {
    if (!url.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/urlshorten/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim(), ttlHours: ttl, alias: alias.trim() || undefined }),
      });
      const data = await res.json();
      if (data.error) { alert(data.error); setLoading(false); return; }
      setResult(data);
      setUrl(''); setAlias('');
      fetchList();
    } catch {}
    setLoading(false);
  };

  const visit = async (code) => {
    const res = await fetch(`/api/urlshorten/resolve/${code}`);
    const data = await res.json();
    if (data.url) window.open(data.url, '_blank');
    fetchList();
  };

  const copy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(''), 2000);
  };

  const remove = async (code) => {
    await fetch(`/api/urlshorten/${code}`, { method: 'DELETE' });
    fetchList();
    if (result?.code === code) setResult(null);
  };

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header info */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">🔗 URL Shortener</div>
        <div className="text-slate-400 text-sm">
          Each short URL is a Valkey <span className="text-violet-300 font-mono">String</span> key with TTL.
          Click counts use <span className="text-violet-300 font-mono">INCR</span>. Index uses a <span className="text-violet-300 font-mono">Sorted Set</span>.
        </div>
      </div>

      {/* Create form */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 flex flex-col gap-3">
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a long URL (https://...)"
          className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500 font-mono"
        />
        <div className="flex gap-2">
          <input
            type="text"
            value={alias}
            onChange={(e) => setAlias(e.target.value)}
            placeholder="Custom alias (optional)"
            maxLength={12}
            className="flex-1 bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
          />
          <select
            value={ttl}
            onChange={(e) => setTtl(Number(e.target.value))}
            className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-2 text-sm focus:outline-none"
          >
            {[1, 6, 24, 72, 168].map((h) => (
              <option key={h} value={h}>{h < 24 ? `${h}h` : `${h / 24}d`}</option>
            ))}
          </select>
          <button
            onClick={create}
            disabled={loading || !url.trim()}
            className="px-4 py-2 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg text-sm font-semibold transition-colors"
          >
            {loading ? '…' : 'Shorten'}
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="bg-emerald-900/30 rounded-xl border border-emerald-700/50 p-4">
          <div className="text-emerald-300 font-semibold text-sm mb-2">✓ Short URL created</div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-white bg-slate-900 rounded px-3 py-1.5 text-sm flex-1 truncate">
              {result.shortUrl}
            </span>
            <button
              onClick={() => copy(result.shortUrl, result.code)}
              className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded text-xs transition-colors"
            >
              {copied === result.code ? '✓ Copied' : 'Copy'}
            </button>
            <button
              onClick={() => visit(result.code)}
              className="px-3 py-1.5 bg-violet-700 hover:bg-violet-600 text-white rounded text-xs transition-colors"
            >
              Visit ↗
            </button>
          </div>
          <div className="text-slate-400 text-xs mt-2 truncate">→ {result.url}</div>
          <div className="text-slate-500 text-xs mt-1">
            Valkey key: <span className="font-mono text-violet-400">url:{result.code}</span> · TTL: {result.ttlHours}h
          </div>
        </div>
      )}

      {/* List */}
      {list.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
          <div className="px-4 py-2 border-b border-slate-700 flex items-center justify-between">
            <span className="text-slate-400 text-xs font-semibold uppercase">All Short URLs ({list.length})</span>
            <button onClick={fetchList} className="text-slate-500 hover:text-white text-xs">↻ refresh</button>
          </div>
          <div className="divide-y divide-slate-700/50">
            {list.map((item) => (
              <div key={item.code} className="px-4 py-3 flex items-start gap-3 group hover:bg-slate-750">
                <div className="flex flex-col min-w-0 flex-1 gap-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-violet-300 text-sm font-bold">{item.code}</span>
                    <span className="text-slate-500 text-xs">{item.clicks} clicks</span>
                    <span className="text-slate-600 text-xs">TTL: {formatTTL(item.ttl)}</span>
                  </div>
                  <div className="text-slate-400 text-xs truncate">{item.url}</div>
                  <div className="text-slate-600 text-xs">{timeAgo(item.createdAt)}</div>
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => copy(item.shortUrl || `http://localhost:3001/r/${item.code}`, item.code + '_list')}
                    className="px-2 py-1 bg-slate-700 text-slate-300 rounded text-xs hover:bg-slate-600"
                  >
                    {copied === item.code + '_list' ? '✓' : 'Copy'}
                  </button>
                  <button
                    onClick={() => visit(item.code)}
                    className="px-2 py-1 bg-violet-800 text-violet-200 rounded text-xs hover:bg-violet-700"
                  >
                    ↗
                  </button>
                  <button
                    onClick={() => remove(item.code)}
                    className="px-2 py-1 bg-red-950 text-red-400 rounded text-xs hover:bg-red-900"
                  >
                    DEL
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {list.length === 0 && !loading && (
        <div className="text-center text-slate-600 py-6 text-sm">No short URLs yet. Create one above.</div>
      )}
    </div>
  );
}
