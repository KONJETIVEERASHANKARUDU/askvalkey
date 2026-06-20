import { useState, useEffect } from 'react';

const STREAMS = ['orders', 'events', 'logs', 'payments', 'alerts'];
const STREAM_COLORS = { orders: 'blue', events: 'violet', logs: 'slate', payments: 'emerald', alerts: 'red' };

const SAMPLE_DATA = {
  orders: [{ action: 'place_order', item: 'Valkey T-Shirt', qty: '2', userId: 'user_42' }, { action: 'cancel_order', orderId: 'ORD_999', reason: 'OOS' }],
  events: [{ event: 'page_view', page: '/dashboard', userId: 'u_101' }, { event: 'button_click', element: 'ask_valkey', ts: String(Date.now()) }],
  logs: [{ level: 'info', msg: 'Cache hit', key: 'qa:valkey' }, { level: 'warn', msg: 'High memory usage', used: '48MB' }],
  payments: [{ type: 'credit', amount: '250', currency: 'VC', from: 'alice', to: 'bob' }, { type: 'refund', txId: 'TX_111', amount: '50' }],
  alerts: [{ severity: 'critical', service: 'api', msg: 'Error rate > 5%' }, { severity: 'warn', service: 'cache', msg: 'Hit rate dropped' }],
};

const COLORS = { blue: 'text-blue-400 bg-blue-900/30 border-blue-700', violet: 'text-violet-400 bg-violet-900/30 border-violet-700', slate: 'text-slate-300 bg-slate-800 border-slate-600', emerald: 'text-emerald-400 bg-emerald-900/30 border-emerald-700', red: 'text-red-400 bg-red-900/30 border-red-700' };

export default function StreamsProcessor() {
  const [stream, setStream] = useState('events');
  const [messages, setMessages] = useState([]);
  const [info, setInfo] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastId, setLastId] = useState('-');

  const loadInfo = async () => {
    const r = await fetch('/api/streams/info').catch(() => null);
    if (r?.ok) setInfo(await r.json());
  };

  const loadMessages = async (s = stream) => {
    const r = await fetch(`/api/streams/read/${s}?count=30`).catch(() => null);
    if (r?.ok) { const d = await r.json(); setMessages(d.messages || []); }
  };

  useEffect(() => { loadInfo(); loadMessages(); }, []);
  useEffect(() => { loadMessages(stream); }, [stream]);

  const publish = async (data) => {
    setLoading(true);
    await fetch('/api/streams/publish', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stream, data }),
    }).catch(() => {});
    await Promise.all([loadMessages(), loadInfo()]);
    setLoading(false);
  };

  const clear = async () => {
    await fetch(`/api/streams/clear/${stream}`, { method: 'DELETE' }).catch(() => {});
    await Promise.all([loadMessages(), loadInfo()]);
  };

  const color = COLORS[STREAM_COLORS[stream]];

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-white font-bold text-lg">Streams Processor</h2>
        <p className="text-slate-400 text-sm">Valkey Streams — <code className="text-emerald-400">XADD</code> / <code className="text-emerald-400">XREAD</code> / <code className="text-emerald-400">XRANGE</code></p>
      </div>

      {/* Stream info cards */}
      <div className="grid grid-cols-5 gap-2">
        {STREAMS.map((s) => {
          const inf = info.find((i) => i.stream === s);
          const c = COLORS[STREAM_COLORS[s]];
          return (
            <button key={s} onClick={() => setStream(s)}
              className={`p-3 rounded-xl border text-left transition-all ${stream === s ? c : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-500'}`}>
              <div className="text-xs font-semibold uppercase">{s}</div>
              <div className="text-xl font-bold mt-1">{inf?.length || 0}</div>
              <div className="text-xs opacity-60">entries</div>
            </button>
          );
        })}
      </div>

      {/* Publish quick buttons */}
      <div className="bg-slate-800 rounded-xl p-4">
        <div className="flex justify-between items-center mb-3">
          <h3 className="text-slate-300 font-semibold">Publish to <span className={`font-mono ${COLORS[STREAM_COLORS[stream]].split(' ')[0]}`}>{stream}</span></h3>
          <button onClick={clear} className="text-xs text-slate-500 hover:text-red-400">Clear stream</button>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_DATA[stream]?.map((data, i) => (
            <button key={i} onClick={() => publish(data)} disabled={loading}
              className={`px-3 py-1.5 rounded-lg text-xs border ${color} hover:opacity-80 transition-all disabled:opacity-40`}>
              XADD {stream} * {Object.entries(data).slice(0, 2).map(([k, v]) => `${k} ${v}`).join(' ')}...
            </button>
          ))}
        </div>
      </div>

      {/* Message feed */}
      <div className="bg-slate-800 rounded-xl overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-700 flex justify-between items-center">
          <h3 className="text-slate-300 font-semibold">Stream: {stream} ({messages.length} entries)</h3>
          <button onClick={() => loadMessages()} className="text-xs text-slate-500 hover:text-slate-300">↻ Refresh</button>
        </div>
        <div className="max-h-72 overflow-y-auto divide-y divide-slate-700/50">
          {messages.length === 0 && <div className="px-4 py-6 text-center text-slate-500 text-sm">No entries yet. Publish some messages above.</div>}
          {[...messages].reverse().map((m) => {
            const { id, ...fields } = m;
            return (
              <div key={id} className="px-4 py-3 flex gap-3 items-start hover:bg-slate-700/30">
                <span className={`font-mono text-xs px-2 py-1 rounded border ${color} shrink-0`}>{id.split('-')[0]}</span>
                <div className="flex flex-wrap gap-2 text-xs">
                  {Object.entries(fields).map(([k, v]) => (
                    <span key={k} className="bg-slate-900 px-2 py-1 rounded">
                      <span className="text-slate-500">{k}=</span><span className="text-slate-200">{v}</span>
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl p-4">
        <h3 className="text-slate-300 font-semibold mb-2">Valkey Streams vs Lists</h3>
        <div className="grid grid-cols-2 gap-4 text-xs text-slate-400">
          <div><div className="text-emerald-400 font-semibold mb-1">Streams (XADD)</div><ul className="space-y-1"><li>✅ Persistent, never auto-deleted</li><li>✅ Multiple consumers</li><li>✅ Message IDs for replay</li><li>✅ Consumer groups + ACK</li></ul></div>
          <div><div className="text-blue-400 font-semibold mb-1">Lists (LPUSH)</div><ul className="space-y-1"><li>⚡ Simpler, lower overhead</li><li>⚡ FIFO/LIFO queue</li><li>❌ No message IDs</li><li>❌ Single consumer</li></ul></div>
        </div>
      </div>
    </div>
  );
}
