function timeAgo(ts) {
  const s = (Date.now() - ts) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

function simColor(s) {
  if (s >= 0.95) return 'bg-emerald-950 text-emerald-300';
  if (s >= 0.85) return 'bg-yellow-950 text-yellow-300';
  return 'bg-orange-950 text-orange-300';
}

export default function MessageBubble({ role, content, source, responseTime, similarity, ttl, error, retryAfter, timestamp }) {
  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="bg-violet-700 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%]">
          <p className="text-sm leading-relaxed">{content}</p>
          <p className="text-xs text-violet-300 mt-1 text-right">{timeAgo(timestamp)}</p>
        </div>
      </div>
    );
  }

  if (role === 'system' || error) {
    return (
      <div className="flex justify-start">
        <div className="bg-red-950 border border-red-800 text-red-300 rounded-xl px-4 py-2 max-w-[80%]">
          <p className="text-sm">🚦 {content}</p>
          {retryAfter && <p className="text-xs text-red-400 mt-0.5">Retry in {retryAfter}s</p>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex justify-start">
      <div className="bg-slate-700 border border-slate-600 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[85%]">
        <p className="text-sm text-slate-100 leading-relaxed">{content}</p>
        <div className="flex flex-wrap items-center gap-1.5 mt-2">
          {source === 'cache' ? (
            <span className="text-xs bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded-full">⚡ Cache {responseTime}ms</span>
          ) : (
            <span className="text-xs bg-blue-950 text-blue-400 px-2 py-0.5 rounded-full">🤖 Breeth AI {responseTime}ms</span>
          )}
          {similarity != null && (
            <span className={`text-xs px-2 py-0.5 rounded-full ${simColor(similarity)}`}>
              {Math.round(similarity * 100)}% match
            </span>
          )}
          {ttl != null && ttl > 0 && (
            <span className="text-xs text-slate-500">Expires in {Math.ceil(ttl / 60)} min</span>
          )}
          <span className="text-xs text-slate-500 ml-auto">{timeAgo(timestamp)}</span>
        </div>
      </div>
    </div>
  );
}
