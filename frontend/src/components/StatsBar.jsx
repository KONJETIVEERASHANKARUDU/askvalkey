import { useEffect, useRef, useState } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

function Tile({ label, value, color, prefix = '', suffix = '' }) {
  const [flash, setFlash] = useState(false);
  const prev = useRef(value);
  useEffect(() => {
    if (prev.current !== value) {
      setFlash(true);
      const t = setTimeout(() => setFlash(false), 600);
      prev.current = value;
      return () => clearTimeout(t);
    }
  }, [value]);
  return (
    <div className={`bg-slate-800 rounded-xl p-3 flex-1 border transition-all ${flash ? 'border-emerald-500' : 'border-slate-700'}`}>
      <div className="text-slate-400 text-xs uppercase tracking-wider mb-1">{label}</div>
      <div className={`text-xl font-bold transition-colors ${flash ? 'text-emerald-400' : color}`}>
        {prefix}{value}{suffix}
      </div>
    </div>
  );
}

export default function StatsBar() {
  const { stats } = useSocket();
  const hitColor = stats.hitRate >= 60 ? 'text-emerald-400' : stats.hitRate >= 30 ? 'text-yellow-400' : 'text-red-400';
  return (
    <div className="flex gap-3 px-4 py-2 shrink-0">
      <Tile label="Total Questions" value={stats.totalQuestions} color="text-white" />
      <Tile label="Cache Hit Rate" value={parseFloat(stats.hitRate || 0).toFixed(1)} color={hitColor} suffix="%" />
      <Tile label="AI Calls Saved" value={stats.cacheHits} color="text-blue-400" />
      <Tile label="Cost Saved" value={parseFloat(stats.costSaved || 0).toFixed(4)} color="text-emerald-400" prefix="$" />
    </div>
  );
}
