import { useEffect, useRef } from 'react';
import MessageBubble from './MessageBubble.jsx';

export default function MessageList({ messages }) {
  const bottomRef = useRef(null);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  if (messages.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center p-8 gap-3">
        <div className="text-5xl">⚡</div>
        <div className="text-slate-300 font-medium">Ask anything</div>
        <div className="text-slate-500 text-xs max-w-xs">
          First answer comes from Breeth AI memory.<br />
          Same question twice? Instant Valkey cache hit.
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
      {messages.map((msg, i) => <MessageBubble key={i} {...msg} />)}
      <div ref={bottomRef} />
    </div>
  );
}
