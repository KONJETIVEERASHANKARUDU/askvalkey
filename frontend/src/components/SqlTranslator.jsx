import { useState } from 'react';

const EXAMPLES = [
  'SELECT * FROM users WHERE id = 42',
  "SELECT name FROM products WHERE id = 'p001'",
  'SELECT * FROM scores ORDER BY score DESC LIMIT 10',
  'SELECT COUNT(*) FROM sessions',
  "INSERT INTO users (id, name, email) VALUES ('u1', 'Alice', 'alice@ex.com')",
  "UPDATE users SET email = 'new@ex.com' WHERE id = 'u1'",
  "DELETE FROM users WHERE id = 'u1'",
  'CREATE TABLE orders',
  'SELECT * FROM a JOIN b ON a.id = b.user_id',
  'SELECT region, COUNT(*) FROM events GROUP BY region',
];

const DS_COLORS = {
  Hash: 'bg-blue-900 text-blue-300',
  'Sorted Set': 'bg-emerald-900 text-emerald-300',
  'String (Counter)': 'bg-violet-900 text-violet-300',
  'String / Any': 'bg-violet-900 text-violet-300',
  'Any': 'bg-slate-700 text-slate-300',
  'Pipeline / Hash': 'bg-amber-900 text-amber-300',
  'Hash + Sorted Set': 'bg-rose-900 text-rose-300',
  Set: 'bg-rose-900 text-rose-300',
  'N/A': 'bg-slate-700 text-slate-500',
};

export default function SqlTranslator() {
  const [sql, setSql] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);

  const translate = async (query) => {
    const q = query ?? sql;
    if (!q.trim()) return;
    setLoading(true);
    try {
      const res = await fetch('/api/sql-translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql: q }),
      });
      const data = await res.json();
      setResult(data);
      setHistory((prev) => [data, ...prev].slice(0, 6));
      setSql(q);
    } catch {}
    setLoading(false);
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      translate();
    }
  };

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">SQL → Valkey Command Translator</div>
        <div className="text-slate-400 text-sm">
          Type a SQL query and see the equivalent Valkey command and data structure pattern.
        </div>
      </div>

      {/* Input */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-700 bg-slate-750">
          <span className="text-slate-400 text-xs font-mono">SQL</span>
        </div>
        <textarea
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          onKeyDown={handleKey}
          placeholder={`e.g. SELECT * FROM users WHERE id = 42\nPress Enter to translate`}
          rows={3}
          className="w-full bg-transparent text-white font-mono text-sm px-4 py-3 focus:outline-none resize-none"
        />
        <div className="flex justify-between items-center px-4 py-2 border-t border-slate-700">
          <span className="text-slate-500 text-xs">Press Enter to translate</span>
          <button
            onClick={() => translate()}
            disabled={loading || !sql.trim()}
            className="px-4 py-1.5 bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white rounded-lg text-sm transition-colors"
          >
            {loading ? 'Translating…' : 'Translate →'}
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className="bg-slate-800 rounded-xl border border-violet-700/50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-violet-900/30 border-b border-violet-700/30">
            <span className="text-violet-300 text-xs font-semibold uppercase tracking-wider">Valkey Command</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold ${DS_COLORS[result.dataStructure] || DS_COLORS['N/A']}`}>
              {result.dataStructure}
            </span>
          </div>
          <div className="p-4">
            <pre className="bg-slate-900 rounded-lg p-3 text-emerald-300 font-mono text-sm overflow-x-auto whitespace-pre-wrap">
              {result.command}
            </pre>
            <p className="text-slate-300 text-sm mt-3">{result.explanation}</p>
            {result.valkey_doc && (
              <a
                href={result.valkey_doc}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 text-violet-400 hover:text-violet-300 text-xs underline"
              >
                📖 Valkey docs →
              </a>
            )}
          </div>
        </div>
      )}

      {/* Quick examples */}
      <div>
        <div className="text-slate-500 text-xs mb-2">Quick examples:</div>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              onClick={() => {
                setSql(ex);
                translate(ex);
              }}
              className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded text-xs font-mono transition-colors border border-slate-700 hover:border-slate-500"
            >
              {ex.slice(0, 35)}{ex.length > 35 ? '…' : ''}
            </button>
          ))}
        </div>
      </div>

      {/* History */}
      {history.length > 1 && (
        <div>
          <div className="text-slate-500 text-xs mb-2">Recent translations:</div>
          <div className="flex flex-col gap-2">
            {history.slice(1).map((h, i) => (
              <button
                key={i}
                onClick={() => { setSql(h.input); setResult(h); }}
                className="bg-slate-800 rounded-lg px-3 py-2 border border-slate-700 hover:border-slate-500 text-left transition-colors"
              >
                <div className="text-slate-400 text-xs font-mono truncate">{h.input}</div>
                <div className="text-emerald-400 text-xs font-mono truncate mt-0.5">{h.command}</div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
