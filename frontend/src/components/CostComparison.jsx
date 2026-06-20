import { useSocket } from '../context/SocketContext.jsx';

const COST = 0.002;

export default function CostComparison() {
  const { stats } = useSocket();
  const costWithout = (stats.totalQuestions * COST).toFixed(4);
  const costWith = (stats.aiCalls * COST).toFixed(4);
  const pct = stats.totalQuestions > 0 ? Math.round((stats.cacheHits / stats.totalQuestions) * 100) : 0;

  return (
    <div className="mx-4 mb-2 bg-slate-800 border border-slate-700 rounded-xl px-5 py-2 flex items-center justify-between text-sm shrink-0">
      <div className="flex items-center gap-2">
        <span className="text-slate-400 text-xs">❌ Without AskValkey:</span>
        <span className="text-red-400 font-mono font-semibold">${costWithout}/session</span>
      </div>
      <div className={`font-bold text-sm px-3 py-0.5 rounded-full ${pct > 50 ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-400'}`}>
        {pct}% saved ↓
      </div>
      <div className="flex items-center gap-2">
        <span className="text-slate-400 text-xs">✅ With AskValkey:</span>
        <span className="text-emerald-400 font-mono font-semibold">${costWith}/session</span>
      </div>
    </div>
  );
}
