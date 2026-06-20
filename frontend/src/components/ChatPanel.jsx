import { useState, useCallback } from 'react';
import { useSocket } from '../context/SocketContext.jsx';
import MessageList from './MessageList.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import InputBar from './InputBar.jsx';
import AgentMemoryBadge from './AgentMemoryBadge.jsx';

export default function ChatPanel() {
  const { sessionId } = useSocket();
  const [messages, setMessages] = useState([]);
  const [isTyping, setIsTyping] = useState(false);
  const [remaining, setRemaining] = useState(5);
  const [aiEnabled] = useState(true);

  const handleAsk = useCallback(async (question) => {
    setMessages((prev) => [...prev, { role: 'user', content: question, timestamp: Date.now() }]);
    setIsTyping(true);

    try {
      const headers = { 'Content-Type': 'application/json' };
      const aiToggle = localStorage.getItem('askvalkey_ai_enabled');
      if (aiToggle === 'false') headers['X-AI-Disabled'] = 'true';

      const res = await fetch('/api/ask', {
        method: 'POST',
        headers,
        body: JSON.stringify({ question, sessionId }),
      });
      const data = await res.json();
      setIsTyping(false);

      if (!res.ok) {
        setMessages((prev) => [...prev, { role: 'system', content: data.message || 'Something went wrong', error: true, retryAfter: data.retryAfter, timestamp: Date.now() }]);
        return;
      }

      setMessages((prev) => [...prev, { role: 'assistant', content: data.answer, source: data.source, responseTime: data.responseTime, similarity: data.similarity, ttl: data.ttl, timestamp: Date.now() }]);
      if (data.remaining !== undefined) setRemaining(data.remaining);
    } catch {
      setIsTyping(false);
      setMessages((prev) => [...prev, { role: 'system', content: 'Network error. Please try again.', error: true, timestamp: Date.now() }]);
    }
  }, [sessionId]);

  const handleClear = async () => {
    await fetch(`/api/history/${sessionId}`, { method: 'DELETE' });
    setMessages([]);
  };

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl flex flex-col h-full overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-700 shrink-0">
        <h2 className="font-semibold text-white text-sm">💬 Chat</h2>
        <div className="flex items-center gap-3">
          <AgentMemoryBadge sessionId={sessionId} />
          <button onClick={handleClear} className="text-xs text-slate-400 hover:text-white px-2 py-1 rounded hover:bg-slate-700 transition-colors">
            Clear
          </button>
        </div>
      </div>
      <MessageList messages={messages} />
      {isTyping && <TypingIndicator />}
      <InputBar onAsk={handleAsk} isLoading={isTyping} remaining={remaining} sessionId={sessionId} />
    </div>
  );
}
