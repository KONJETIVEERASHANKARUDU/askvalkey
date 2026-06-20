import { useState, useRef, useEffect } from 'react';
import SuggestionDropdown from './SuggestionDropdown.jsx';

const MAX = 500;

export default function InputBar({ onAsk, isLoading, remaining }) {
  const [value, setValue] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showSug, setShowSug] = useState(false);
  const debounceRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (value.length < 3) { setSuggestions([]); setShowSug(false); return; }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      try {
        const r = await fetch(`/api/suggestions?q=${encodeURIComponent(value)}`);
        const d = await r.json();
        const s = d.suggestions || [];
        setSuggestions(s);
        setShowSug(s.length > 0);
      } catch { /* ignore */ }
    }, 300);
  }, [value]);

  function submit() {
    const q = value.trim();
    if (!q || isLoading) return;
    setValue('');
    setSuggestions([]);
    setShowSug(false);
    onAsk(q);
  }

  function onKeyDown(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
    if (e.key === 'Escape') setShowSug(false);
  }

  function selectSuggestion(q) {
    setValue(q);
    setShowSug(false);
    textareaRef.current?.focus();
  }

  const rc = remaining ?? 5;

  return (
    <div className="border-t border-slate-700 p-3 relative shrink-0">
      {showSug && <SuggestionDropdown suggestions={suggestions} onSelect={selectSuggestion} onClose={() => setShowSug(false)} />}
      <div className="flex items-end gap-2">
        <div className="flex-1 relative">
          <textarea
            ref={textareaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Ask anything… (Enter to send, Shift+Enter for new line)"
            disabled={isLoading}
            maxLength={MAX}
            rows={2}
            className="w-full bg-slate-700 border border-slate-600 rounded-xl px-3 py-2 text-sm text-white placeholder-slate-500 resize-none focus:outline-none focus:border-violet-500 disabled:opacity-50"
          />
          <div className="absolute bottom-2 right-2 text-xs text-slate-600">{MAX - value.length}/{MAX}</div>
        </div>
        <button
          onClick={submit}
          disabled={isLoading || !value.trim()}
          className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-xl px-4 py-2 text-sm font-semibold transition-colors shrink-0"
        >
          {isLoading ? '⏳' : 'Ask'}
        </button>
      </div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-xs text-slate-600">Shift+Enter for new line</span>
        <div className="flex items-center gap-1 text-xs text-slate-500">
          <span>AI calls:</span>
          <div className="flex gap-0.5 mx-1">
            {[...Array(5)].map((_, i) => (
              <div key={i} className={`w-2 h-2 rounded-sm ${i < rc ? 'bg-blue-500' : 'bg-slate-600'}`} />
            ))}
          </div>
          <span>{rc}/5</span>
        </div>
      </div>
    </div>
  );
}
