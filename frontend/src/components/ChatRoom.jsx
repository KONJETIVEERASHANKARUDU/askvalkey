import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

const ROOMS = ['general', 'valkey', 'hackathon', 'random'];
const ROOM_COLORS = { general: 'violet', valkey: 'blue', hackathon: 'emerald', random: 'amber' };

export default function ChatRoom() {
  const { socket } = useSocket();
  const [room, setRoom] = useState('general');
  const [user, setUser] = useState(() => `user_${Math.random().toString(36).slice(2, 6)}`);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [presence, setPresence] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [typing, setTyping] = useState([]);
  const [typingTimer, setTypingTimer] = useState(null);
  const bottomRef = useRef(null);

  // Load history + presence when room changes
  useEffect(() => {
    fetch(`/api/chat/history/${room}`)
      .then((r) => r.json())
      .then(setMessages)
      .catch(() => {});
    fetch(`/api/chat/presence/${room}`)
      .then((r) => r.json())
      .then(setPresence)
      .catch(() => {});
    fetch('/api/chat/rooms')
      .then((r) => r.json())
      .then(setRooms)
      .catch(() => {});
  }, [room]);

  // Socket.IO real-time events
  useEffect(() => {
    if (!socket) return;
    const handleEvent = (evt) => {
      if (evt.type === 'chat_message' && evt.room === room) {
        setMessages((prev) => [...prev, evt]);
        setTyping((prev) => prev.filter((u) => u !== evt.user));
      }
      if (evt.type === 'chat_typing' && evt.room === room && evt.user !== user) {
        setTyping((prev) => {
          if (prev.includes(evt.user)) return prev;
          return [...prev, evt.user];
        });
        setTimeout(() => setTyping((prev) => prev.filter((u) => u !== evt.user)), 3000);
      }
    };
    socket.on('event', handleEvent);
    return () => socket.off('event', handleEvent);
  }, [socket, room, user]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendTyping = () => {
    if (typingTimer) clearTimeout(typingTimer);
    fetch('/api/chat/typing', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room, user }),
    }).catch(() => {});
    const t = setTimeout(() => setTypingTimer(null), 3000);
    setTypingTimer(t);
  };

  const sendMessage = async () => {
    const msg = message.trim();
    if (!msg || !user.trim()) return;
    setMessage('');
    await fetch('/api/chat/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ room, user: user.trim(), message: msg }),
    }).catch(() => {});
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); }
    else sendTyping();
  };

  const colorMap = { violet: 'bg-violet-600', blue: 'bg-blue-600', emerald: 'bg-emerald-600', amber: 'bg-amber-600' };
  const borderMap = { violet: 'border-violet-500', blue: 'border-blue-500', emerald: 'border-emerald-500', amber: 'border-amber-500' };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
      {/* Room list */}
      <div className="space-y-2">
        <h3 className="text-slate-400 text-xs uppercase font-semibold mb-3">Rooms</h3>
        {ROOMS.map((r) => {
          const count = rooms.find((x) => x.room === r)?.messages || 0;
          const col = ROOM_COLORS[r];
          return (
            <button
              key={r}
              onClick={() => setRoom(r)}
              className={`w-full flex justify-between items-center px-3 py-2 rounded-lg text-sm transition-all border ${
                room === r ? `${colorMap[col]} text-white border-transparent` : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              <span># {r}</span>
              <span className={`text-xs ${room === r ? 'text-white/70' : 'text-slate-500'}`}>{count}</span>
            </button>
          );
        })}

        {/* Presence */}
        {presence.length > 0 && (
          <div className="mt-4">
            <h3 className="text-slate-400 text-xs uppercase font-semibold mb-2">Online ({presence.length})</h3>
            {presence.map((u) => (
              <div key={u} className="flex items-center gap-2 py-1 text-sm text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                {u}
              </div>
            ))}
          </div>
        )}

        {/* Valkey info */}
        <div className="mt-4 p-3 bg-slate-800 rounded-lg text-xs text-slate-400 space-y-1">
          <div className="font-semibold text-slate-300 mb-1">Valkey Patterns</div>
          <div>📋 <code>LPUSH</code> message store</div>
          <div>📋 <code>LTRIM</code> capped at 50</div>
          <div>👤 <code>HSET</code> presence map</div>
          <div>📡 <code>PUBLISH</code> real-time</div>
        </div>
      </div>

      {/* Chat panel */}
      <div className={`lg:col-span-3 flex flex-col bg-slate-800 rounded-xl border ${borderMap[ROOM_COLORS[room]]} overflow-hidden`} style={{ height: '500px' }}>
        {/* Header */}
        <div className={`px-4 py-3 ${colorMap[ROOM_COLORS[room]]} flex items-center justify-between`}>
          <span className="font-semibold text-white"># {room}</span>
          <div className="flex items-center gap-2">
            <input
              value={user}
              onChange={(e) => setUser(e.target.value)}
              placeholder="Your name"
              className="bg-white/20 text-white placeholder-white/50 text-sm px-2 py-1 rounded outline-none w-28"
            />
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="text-center text-slate-500 mt-16 text-sm">No messages yet. Start the conversation!</div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={`flex gap-3 ${m.user === user ? 'flex-row-reverse' : ''}`}>
              <div className="w-8 h-8 rounded-full bg-slate-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                {m.user?.[0]?.toUpperCase() || '?'}
              </div>
              <div className={`max-w-xs lg:max-w-md ${m.user === user ? 'items-end' : 'items-start'} flex flex-col`}>
                <div className="text-xs text-slate-500 mb-1">{m.user}</div>
                <div className={`px-3 py-2 rounded-2xl text-sm ${m.user === user ? `${colorMap[ROOM_COLORS[room]]} text-white` : 'bg-slate-700 text-slate-100'}`}>
                  {m.message}
                </div>
                <div className="text-xs text-slate-600 mt-1">{new Date(m.ts).toLocaleTimeString()}</div>
              </div>
            </div>
          ))}
          {typing.map((u) => (
            <div key={u} className="flex gap-2 items-center text-xs text-slate-500">
              <span className="w-6 h-6 rounded-full bg-slate-600 flex items-center justify-center text-xs">{u[0]?.toUpperCase()}</span>
              <span>{u} is typing…</span>
              <span className="animate-pulse">●●●</span>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        {/* Input */}
        <div className="px-4 py-3 bg-slate-900 border-t border-slate-700 flex gap-2">
          <input
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKey}
            placeholder={`Message #${room}`}
            className="flex-1 bg-slate-700 text-white text-sm px-3 py-2 rounded-lg outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={sendMessage}
            disabled={!message.trim()}
            className="bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white px-4 py-2 rounded-lg text-sm font-medium"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
