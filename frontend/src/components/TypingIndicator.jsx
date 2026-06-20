export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-2 px-4 py-2 shrink-0">
      <div className="bg-slate-700 rounded-xl px-4 py-2 flex items-center gap-2">
        <span className="text-xs text-blue-400">🤖 Breeth AI is thinking</span>
        {[0, 1, 2].map((i) => (
          <div key={i} className="w-1.5 h-1.5 bg-blue-400 rounded-full animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
        ))}
      </div>
    </div>
  );
}
