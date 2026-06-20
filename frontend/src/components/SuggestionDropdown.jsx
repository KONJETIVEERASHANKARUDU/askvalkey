import { useEffect, useRef } from 'react';

export default function SuggestionDropdown({ suggestions, onSelect, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    function handleClick(e) { if (ref.current && !ref.current.contains(e.target)) onClose(); }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  return (
    <div ref={ref} className="absolute bottom-full left-3 right-3 mb-1 bg-slate-700 border border-slate-600 rounded-xl shadow-xl z-50 overflow-hidden">
      {suggestions.map((s, i) => (
        <button
          key={i}
          onClick={() => onSelect(s.question)}
          className="w-full flex items-center justify-between px-3 py-2 hover:bg-slate-600 text-left transition-colors border-b border-slate-600 last:border-0"
        >
          <span className="text-sm text-slate-200 truncate">{s.question}</span>
          <div className="flex items-center gap-1.5 ml-2 shrink-0">
            {s.cached && <span className="text-xs bg-emerald-950 text-emerald-400 px-1.5 py-0.5 rounded-full">⚡</span>}
            <span className="text-xs text-slate-400">×{s.count}</span>
          </div>
        </button>
      ))}
    </div>
  );
}
