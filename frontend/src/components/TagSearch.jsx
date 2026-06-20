import { useState, useEffect } from 'react';

const TAG_COLORS = ['bg-violet-900/40 text-violet-300', 'bg-blue-900/40 text-blue-300', 'bg-emerald-900/40 text-emerald-300', 'bg-orange-900/40 text-orange-300', 'bg-pink-900/40 text-pink-300', 'bg-cyan-900/40 text-cyan-300'];

export default function TagSearch() {
  const [tags, setTags] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [results, setResults] = useState(null);
  const [mode, setMode] = useState('SINTER'); // SINTER or SUNION
  const [seeded, setSeeded] = useState(false);

  async function seed() {
    const res = await fetch('/api/tag-search/seed', { method: 'POST' }).then(r => r.json());
    setSeeded(true);
    loadTags();
  }

  async function loadTags() {
    const res = await fetch('/api/tag-search/tags').then(r => r.json());
    setTags(res.tags || []);
    if (res.tags?.length) setSeeded(true);
  }

  async function search() {
    if (!selected.size) return;
    const tagList = [...selected].join(',');
    const endpoint = mode === 'SINTER' ? `/api/tag-search/search?tags=${tagList}` : `/api/tag-search/union?tags=${tagList}`;
    const res = await fetch(endpoint).then(r => r.json());
    setResults(res);
  }

  function toggleTag(tag) {
    setSelected(s => {
      const n = new Set(s);
      if (n.has(tag)) n.delete(tag); else n.add(tag);
      return n;
    });
    setResults(null);
  }

  useEffect(() => { loadTags(); }, []);

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🏷 Tag-Based Search</h2>
        <p className="text-slate-400 text-xs">SADD per tag · SINTER (AND) · SUNION (OR) · SMEMBERS — Content filtering</p>
      </div>

      {!seeded && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4 text-center">
          <p className="text-slate-400 text-sm mb-3">Index 10 articles across tags</p>
          <button onClick={seed}
            className="bg-violet-700 hover:bg-violet-600 text-white px-6 py-2 rounded-lg font-medium text-sm">
            🌱 Seed Articles
          </button>
        </div>
      )}

      {/* Tag picker */}
      {seeded && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Filter by Tags</div>
          <div className="flex flex-wrap gap-2 mb-3">
            {tags.map(({ tag, count }, i) => (
              <button key={tag} onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${selected.has(tag) ? 'ring-2 ring-white/30 opacity-100' : 'opacity-60 hover:opacity-100'} ${TAG_COLORS[i % TAG_COLORS.length]}`}>
                #{tag} ({count})
              </button>
            ))}
          </div>

          {/* Mode selector */}
          <div className="flex gap-2 mb-3">
            {['SINTER', 'SUNION'].map(m => (
              <button key={m} onClick={() => setMode(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${mode === m ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-400 hover:text-slate-200'}`}>
                {m} ({m === 'SINTER' ? 'ALL tags' : 'ANY tag'})
              </button>
            ))}
          </div>

          <button onClick={search} disabled={!selected.size}
            className="w-full bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white py-2 rounded-lg font-medium text-sm">
            Search ({selected.size} tag{selected.size !== 1 ? 's' : ''} selected)
          </button>

          {selected.size > 0 && (
            <div className="mt-2 text-xs font-mono text-slate-500">
              {mode} {[...selected].map(t => `tag:${t}`).join(' ')}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {results && (
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex justify-between items-center mb-3">
            <div>
              <span className="text-violet-300 font-bold font-mono">{results.operation}</span>
              <span className="text-slate-400 text-sm ml-2">{results.count} articles match</span>
            </div>
          </div>
          {results.articles?.length === 0 && (
            <p className="text-slate-500 text-sm">No articles match all selected tags (try SUNION)</p>
          )}
          {results.articles?.map(a => (
            <div key={a.id} className="bg-slate-900 rounded-lg p-3 mb-2">
              <div className="text-slate-200 text-sm font-medium mb-1">{a.title}</div>
              <div className="flex flex-wrap gap-1">
                {(a.tags || '').split(',').map(t => (
                  <span key={t} className={`text-xs px-2 py-0.5 rounded-full ${TAG_COLORS[tags.findIndex(tg => tg.tag === t) % TAG_COLORS.length] || 'bg-slate-700 text-slate-400'}`}>
                    #{t}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
