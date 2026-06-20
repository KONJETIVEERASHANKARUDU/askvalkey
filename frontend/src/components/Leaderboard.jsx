import { useSocket } from '../context/SocketContext.jsx';

const RANK_COLOR = ['text-yellow-400', 'text-slate-300', 'text-amber-600'];

export default function Leaderboard() {
  const { leaderboard } = useSocket();

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl flex flex-col overflow-hidden flex-1 min-h-0">
      <div className="px-4 py-2.5 border-b border-slate-700 shrink-0">
        <span className="font-semibold text-white text-sm">🏆 Top Questions</span>
      </div>
      <div className="overflow-y-auto flex-1">
        {leaderboard.length === 0 ? (
          <div className="text-center text-slate-500 text-xs p-4">No questions yet</div>
        ) : (
          leaderboard.map((item) => (
            <div key={item.rank} className="flex items-center gap-2 px-3 py-1.5 border-b border-slate-700 last:border-0">
              <span className={`text-xs font-bold w-4 text-center shrink-0 ${RANK_COLOR[item.rank - 1] || 'text-slate-500'}`}>
                #{item.rank}
              </span>
              <span className="text-xs text-slate-300 flex-1 truncate">{item.question}</span>
              <span className="text-xs text-slate-500 shrink-0">×{item.count}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
