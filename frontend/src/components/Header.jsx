import { useState } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

export default function Header() {
  const { isConnected } = useSocket();
  const [aiEnabled, setAiEnabled] = useState(true);

  async function toggleAI() {
    const next = !aiEnabled;
    setAiEnabled(next);
    try {
      await fetch('/api/ai-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: next }),
      });
    } catch { /* ignore */ }
  }

  return (
    <header className="bg-slate-800 border-b border-slate-700 px-6 py-3 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-3">
        <span className="text-xl font-bold text-white">⚡ AskValkey</span>
        <span className="text-xs bg-violet-700 text-violet-100 px-2 py-0.5 rounded-full">Build Beyond Limits 2.0</span>
      </div>

      <div className="flex items-center gap-4">
        {/* Kill AI toggle */}
        <button
          onClick={toggleAI}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
            aiEnabled
              ? 'bg-blue-600 hover:bg-blue-700 text-white'
              : 'bg-slate-600 hover:bg-slate-500 text-slate-200'
          }`}
        >
          {aiEnabled ? '🤖 AI On' : '🚫 Cache Only'}
        </button>

        {/* Connection dot */}
        <div className="flex items-center gap-1.5 text-xs">
          <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}`} />
          <span className={isConnected ? 'text-emerald-400' : 'text-red-400'}>
            {isConnected ? 'Connected' : 'Disconnected'}
          </span>
        </div>
      </div>
    </header>
  );
}
