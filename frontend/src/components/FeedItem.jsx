const ICONS = { question: '❓', answer: '🤖', cache_hit: '⚡', rate_limited: '🚦', stats_update: '📊' };
const COLORS = { question: 'text-slate-300', answer: 'text-blue-400', cache_hit: 'text-emerald-400', rate_limited: 'text-yellow-400', stats_update: 'text-slate-400' };

function timeAgo(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return `${Math.round(s)}s`;
  return `${Math.floor(s / 60)}m`;
}

export default function FeedItem({ event }) {
  const icon = ICONS[event.type] || '📌';
  const color = COLORS[event.type] || 'text-slate-300';
  const text = event.question ? event.question.slice(0, 42) + (event.question.length > 42 ? '…' : '') : event.type;

  return (
    <div className="flex items-start gap-2 px-3 py-1.5 border-b border-slate-700 last:border-0">
      <span className="text-sm shrink-0 mt-0.5">{icon}</span>
      <div className="flex-1 min-w-0">
        <p className={`text-xs ${color} truncate`}>{text}</p>
        <div className="flex items-center gap-1.5 mt-0.5">
          {event.source && (
            <span className={`text-xs ${event.source === 'cache' ? 'text-emerald-500' : 'text-blue-500'}`}>
              {event.source === 'cache' ? '⚡' : '🤖'}
            </span>
          )}
          {event.responseTime && <span className="text-xs text-slate-500">{event.responseTime}ms</span>}
          <span className="text-xs text-slate-600 ml-auto">{timeAgo(event.timestamp)}</span>
        </div>
      </div>
    </div>
  );
}
