import { useState, useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext.jsx';

const CHANNELS = ['general', 'alerts', 'updates', 'debug'];

export default function PubSubDemo() {
  const { socket } = useSocket();
  const [channel, setChannel] = useState('general');
  const [message, setMessage] = useState('');
  const [channels, setChannels] = useState([]);
  const [history, setHistory] = useState([]);
  const [liveMessages, setLiveMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    loadChannels();
    loadHistory(channel);
  }, [channel]);

  useEffect(() => {
    if (!socket) return;
    const handler = (data) => {
      setLiveMessages(m => [{ ...data, live: true }, ...m.slice(0, 49)]);
    };
    socket.on('pubsub_message', handler);
    return () => socket.off('pubsub_message', handler);
  }, [socket]);

  async function loadChannels() {
    const res = await fetch('/api/pubsub/channels').then(r => r.json());
    setChannels(res.channels || []);
  }

  async function loadHistory(ch) {
    const res = await fetch(`/api/pubsub/history/${ch}`).then(r => r.json());
    setHistory(res.messages || []);
  }

  async function publish() {
    if (!message.trim()) return;
    setSending(true);
    await fetch('/api/pubsub/publish', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel, message }),
    });
    setSending(false);
    setMessage('');
    loadHistory(channel);
    loadChannels();
  }

  const shortChannel = c => c.replace('askvalkey:pubsub:', '');

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">📡 Pub/Sub Demo</h2>
        <p className="text-slate-400 text-xs">PUBLISH · PUBSUB CHANNELS · PUBSUB NUMSUB — Fan-out messaging</p>
      </div>

      {/* Channel selector */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Channel</div>
        <div className="flex flex-wrap gap-2">
          {CHANNELS.map(c => (
            <button key={c} onClick={() => setChannel(c)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${channel === c ? 'bg-violet-600 text-white' : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}>
              # {c}
            </button>
          ))}
        </div>
      </div>

      {/* Publish */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Publish Message</div>
        <div className="flex gap-2">
          <input value={message} onChange={e => setMessage(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && publish()}
            placeholder={`Message to #${channel}…`}
            className="flex-1 bg-slate-700 border border-slate-600 text-white rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-violet-500" />
          <button onClick={publish} disabled={sending || !message.trim()}
            className="bg-violet-700 hover:bg-violet-600 disabled:opacity-50 text-white px-4 py-2 rounded-lg font-medium text-sm">
            PUBLISH
          </button>
        </div>
        <div className="mt-2 text-xs text-slate-500 font-mono">
          PUBLISH askvalkey:pubsub:{channel} "{message || '…'}"
        </div>
      </div>

      {/* Channels info */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">PUBSUB CHANNELS</div>
        <div className="flex flex-wrap gap-2">
          {channels.map(c => (
            <div key={c.channel} className="bg-slate-900 rounded-lg px-2 py-1 text-xs">
              <span className="text-violet-300 font-mono"># {shortChannel(c.channel)}</span>
              <span className="text-slate-500 ml-1">({c.subscribers} subs)</span>
            </div>
          ))}
        </div>
        <button onClick={loadChannels} className="mt-2 text-xs text-slate-500 hover:text-slate-300">↺ Refresh</button>
      </div>

      {/* Live feed */}
      {liveMessages.length > 0 && (
        <div className="bg-slate-800 rounded-xl border border-violet-700/40 p-4">
          <div className="text-violet-400 text-xs font-semibold uppercase mb-2">⚡ Live (Socket.IO relay)</div>
          {liveMessages.slice(0, 8).map((m, i) => (
            <div key={i} className="flex gap-2 text-xs mb-1">
              <span className="text-slate-500">{new Date(m.ts).toLocaleTimeString()}</span>
              <span className="text-violet-300 font-mono">#{shortChannel(m.channel)}</span>
              <span className="text-slate-200">{m.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* History */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">History — #{channel}</div>
        {history.length === 0 && <p className="text-slate-500 text-xs">No messages yet</p>}
        {history.map((m, i) => (
          <div key={i} className="flex gap-2 text-xs py-1 border-b border-slate-700/50">
            <span className="text-slate-500">{new Date(m.ts).toLocaleTimeString()}</span>
            <span className="text-slate-200">{m.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
