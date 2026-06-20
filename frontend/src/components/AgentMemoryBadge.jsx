import { useEffect, useState } from 'react';

export default function AgentMemoryBadge({ sessionId }) {
  const [topics, setTopics] = useState([]);

  useEffect(() => {
    if (!sessionId) return;
    const fetch_ = () =>
      fetch(`/api/agent-memory/${sessionId}`).then((r) => r.json()).then((d) => setTopics(d.topics || [])).catch(() => {});
    fetch_();
    const t = setInterval(fetch_, 10000);
    return () => clearInterval(t);
  }, [sessionId]);

  if (!topics.length) return null;

  return (
    <div className="flex items-center gap-1">
      <span className="text-xs text-slate-500">🧠</span>
      {topics.map((topic, i) => (
        <span key={i} title="Remembered in agent memory" className="text-xs bg-violet-950 text-violet-300 px-1.5 py-0.5 rounded-full cursor-default">
          {topic}
        </span>
      ))}
    </div>
  );
}
