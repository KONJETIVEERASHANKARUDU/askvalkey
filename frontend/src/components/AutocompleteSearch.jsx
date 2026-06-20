import { useState, useEffect, useRef } from 'react';

export default function Autocomplete() {
  const [dict, setDict] = useState('valkey');
  const [prefix, setPrefix] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [stats, setStats] = useState([]);
  const [newWord, setNewWord] = useState('');
  const [history, setHistory] = useState([]);
  const debounceRef = useRef(null);

  const loadStats = async () => {
    const r = await fetch('/api/autocomplete/stats').catch(() => null);
    if (r?.ok) setStats(await r.json());
  };

  const search = async (p, d = dict) => {
    if (!p) { setSuggestions([]); return; }
    const r = await fetch(`/api/autocomplete/suggest?dict=${d}&prefix=${encodeURIComponent(p)}&limit=12`).catch(() => null);
    if (r?.ok) { const data = await r.json(); setSuggestions(data.suggestions || []); }
  };

  const handleInput = (val) => {
    setPrefix(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 120);
  };

  const selectSuggestion = (s) => {
    setPrefix(s);
    setSuggestions([]);
    setHistory((prev) => [s, ...prev.filter((x) => x !== s).slice(0, 9)]);
  };

  const addWord = async () => {
    if (!newWord.trim()) return;
    await fetch('/api/autocomplete/add', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ dict, word: newWord.trim() }),
    }).catch(() => {});
    setNewWord('');
    await loadStats();
    if (prefix) search(prefix);
  };

  useEffect(() => { loadStats(); }, []);
  useEffect(() => { search(prefix); }, [dict]);

  const highlight = (text, q) => {
    if (!q || !text.startsWith(q)) return text;
    return <><span className="text-emerald-400 font-bold">{text.slice(0, q.length)}</span>{text.slice(q.length)}</>;
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Autocomplete Search</h2>
        <p className="text-slate-400 text-sm">Lex-sorted set typeahead — <code className="text-emerald-400">ZADD score=0</code> / <code className="text-emerald-400">ZRANGEBYLEX</code></p>
      </div>

      {/* Dict selector */}
      <div className="flex gap-2">
        {['valkey', 'tech'].map((d) => {
          const s = stats.find((x) => x.dict === d);
          return (
            <button key={d} onClick={() => { setDict(d); setPrefix(''); setSuggestions([]); }}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${dict === d ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              {d} ({s?.count || 0} words)
            </button>
          );
        })}
      </div>

      {/* Search box */}
      <div className="relative">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              value={prefix}
              onChange={(e) => handleInput(e.target.value)}
              placeholder={`Type to search ${dict} terms…`}
              className="w-full bg-slate-800 text-white text-lg px-4 py-3 rounded-xl outline-none focus:ring-2 focus:ring-emerald-500 border border-slate-700"
            />
            {prefix && (
              <button onClick={() => { setPrefix(''); setSuggestions([]); }} className="absolute right-3 top-3.5 text-slate-500 hover:text-slate-300 text-sm">✕</button>
            )}
          </div>
        </div>

        {/* Dropdown */}
        {suggestions.length > 0 && (
          <div className="absolute z-10 mt-1 w-full bg-slate-800 border border-slate-600 rounded-xl shadow-xl overflow-hidden">
            {suggestions.map((s) => (
              <button key={s} onClick={() => selectSuggestion(s)}
                className="w-full text-left px-4 py-2.5 text-sm text-slate-200 hover:bg-slate-700 transition-colors border-b border-slate-700/50 last:border-0">
                {highlight(s, prefix.toLowerCase())}
              </button>
            ))}
            <div className="px-4 py-2 text-xs text-slate-600 bg-slate-900">
              ZRANGEBYLEX autocomplete:{dict} [{prefix} [{prefix}&#xff; LIMIT 0 12
            </div>
          </div>
        )}

        {prefix && suggestions.length === 0 && (
          <div className="absolute z-10 mt-1 w-full bg-slate-800 border border-slate-700 rounded-xl p-4 text-slate-500 text-sm">
            No results for "{prefix}"
          </div>
        )}
      </div>

      {/* Recent selections */}
      {history.length > 0 && (
        <div>
          <div className="text-slate-500 text-xs uppercase font-semibold mb-2">Recent Selections</div>
          <div className="flex flex-wrap gap-2">
            {history.map((h) => (
              <button key={h} onClick={() => { setPrefix(h); search(h); }} className="px-3 py-1.5 bg-slate-800 text-slate-300 text-sm rounded-lg hover:bg-slate-700 border border-slate-700">
                {h}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Add word */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-2">Add to Dictionary</h3>
        <div className="flex gap-2">
          <input value={newWord} onChange={(e) => setNewWord(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addWord()} placeholder="New term to add…" className="flex-1 bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none" />
          <button onClick={addWord} disabled={!newWord.trim()} className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-4 py-2 rounded-lg text-sm font-medium">
            ZADD
          </button>
        </div>
        <div className="text-slate-600 text-xs mt-2 font-mono">ZADD autocomplete:{dict} 0 "{newWord || 'word'}"</div>
      </div>

      {/* How it works */}
      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-3">How ZRANGEBYLEX Works</h3>
        <div className="space-y-2 font-mono text-sm text-slate-400">
          <div>All words stored with <span className="text-blue-400">score=0</span> → sorted lexicographically</div>
          <div className="bg-slate-900 p-2 rounded text-xs">
            <span className="text-emerald-400">ZRANGEBYLEX</span> autocomplete:{dict} [<span className="text-amber-400">{prefix || 'va'}</span> [<span className="text-amber-400">{prefix || 'va'}</span>&#xff;
          </div>
          <div className="text-xs text-slate-500">&#xff; = Unicode max char → matches all words starting with the prefix</div>
        </div>
      </div>
    </div>
  );
}
