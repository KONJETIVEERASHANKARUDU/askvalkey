import { useState, useEffect, useRef } from 'react';

const EVENT_COLORS = {
  set: 'text-emerald-300', del: 'text-red-300', expired: 'text-orange-300',
  expire: 'text-yellow-300', lpush: 'text-blue-300', hset: 'text-violet-300',
  incr: 'text-cyan-300', default: 'text-slate-300',
};

function eventColor(msg) {
  return EVENT_COLORS[msg] || EVENT_COLORS.default;
}

export default function KeyspaceEvents() {
  const [config, setConfig] = useState('');
  const [events, setEvents] = useState([]);
  const [polling, setPolling] = useState(false);
  const [configured, setConfigured] = useState(false);
  const [log, setLog] = useState([]);
  const intervalRef = useRef(null);

  async function loadConfig() {
    const r = await fetch('/api/keyspace-events/config').then(r => r.json());
    setConfig(r.value);
    if (r.value && r.value !== '(empty)' && r.value !== '') setConfigured(true);
  }

  async function configure() {
    const r = await fetch('/api/keyspace-events/configure', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flags: 'KEA' }),
    }).then(r => r.json());
    setConfig(r.config);
    setConfigured(true);
    setLog(l => [{ cmd: r.command, result: r.config, ts: Date.now() }, ...l.slice(0, 8)]);
  }

  async function trigger() {
    const r = await fetch('/api/keyspace-events/trigger', { method: 'POST' }).then(r => r.json());
    setLog(l => [{ cmd: 'TRIGGER demo ops', result: r.message, ts: Date.now() }, ...l.slice(0, 8)]);
  }

  async function fetchEvents() {
    const r = await fetch('/api/keyspace-events/events').then(r => r.json());
    setEvents(r.events || []);
  }

  async function clear() {
    await fetch('/api/keyspace-events/clear', { method: 'POST' });
    setEvents([]);
  }

  function togglePoll() {
    if (polling) {
      clearInterval(intervalRef.current);
      setPolling(false);
    } else {
      fetchEvents();
      intervalRef.current = setInterval(fetchEvents, 1000);
      setPolling(true);
    }
  }

  useEffect(() => {
    loadConfig();
    return () => clearInterval(intervalRef.current);
  }, []);

  const keyspaceEvents = events.filter(e => e.channel?.startsWith('__keyspace'));
  const keyeventEvents = events.filter(e => e.channel?.startsWith('__keyevent'));

  return (
    <div className="flex flex-col gap-4 p-4 overflow-y-auto h-full">
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <h2 className="text-white font-bold text-lg mb-1">🔔 Keyspace Events</h2>
        <p className="text-slate-400 text-xs">CONFIG SET notify-keyspace-events KEA — Live event stream from key operations</p>
      </div>

      {/* Config status */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Configuration</div>
        <div className="flex items-center gap-3 mb-3">
          <div className="flex-1">
            <span className="text-slate-400 text-xs">notify-keyspace-events = </span>
            <span className={`font-mono font-bold text-sm ${config && config !== '(empty)' ? 'text-emerald-300' : 'text-red-400'}`}>{config || '(empty)'}</span>
          </div>
          <div className={`w-2 h-2 rounded-full ${configured ? 'bg-emerald-400' : 'bg-red-500'}`} />
          <span className="text-xs text-slate-400">{configured ? 'enabled' : 'disabled'}</span>
        </div>
        <div className="flex gap-2">
          <button onClick={configure} className="bg-violet-700 hover:bg-violet-600 text-white text-xs px-4 py-1.5 rounded-lg">Enable (KEA)</button>
          <button onClick={trigger} className="bg-blue-700 hover:bg-blue-600 text-white text-xs px-4 py-1.5 rounded-lg">⚡ Trigger Ops</button>
          <button onClick={togglePoll} className={`${polling ? 'bg-orange-700 hover:bg-orange-600' : 'bg-emerald-700 hover:bg-emerald-600'} text-white text-xs px-4 py-1.5 rounded-lg`}>
            {polling ? '⏹ Stop' : '▶ Poll'} Events
          </button>
          <button onClick={fetchEvents} className="bg-slate-700 hover:bg-slate-600 text-slate-300 text-xs px-3 py-1.5 rounded-lg">↻</button>
          <button onClick={clear} className="bg-red-900/50 hover:bg-red-700/70 text-red-300 text-xs px-3 py-1.5 rounded-lg">Clear</button>
        </div>
        <div className="text-slate-500 text-xs mt-2">
          KEA = K(keyspace) + E(keyevent) + A(all) — captures SET, DEL, EXPIRE, LPUSH, HSET, etc.
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* __keyevent__ */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-slate-400 text-xs font-semibold uppercase">__keyevent@0__:* ({keyeventEvents.length})</div>
            {polling && <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />}
          </div>
          <div className="text-slate-500 text-xs mb-2">channel = operation, message = key name</div>
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {keyeventEvents.length === 0 && <p className="text-slate-500 text-xs">No events. Enable config then trigger operations.</p>}
            {keyeventEvents.map((e, i) => (
              <div key={i} className="flex items-center gap-2 bg-slate-900 rounded px-2 py-1">
                <span className={`font-mono text-xs font-bold w-16 shrink-0 ${eventColor(e.message)}`}>{e.channel?.replace('__keyevent@0__:', '')}</span>
                <span className="text-slate-300 text-xs font-mono truncate">{e.message}</span>
                <span className="text-slate-600 text-xs ml-auto shrink-0">{new Date(e.ts).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>

        {/* __keyspace__ */}
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-slate-400 text-xs font-semibold uppercase">__keyspace@0__:* ({keyspaceEvents.length})</div>
            {polling && <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />}
          </div>
          <div className="text-slate-500 text-xs mb-2">channel = key name, message = operation</div>
          <div className="max-h-52 overflow-y-auto space-y-0.5">
            {keyspaceEvents.length === 0 && <p className="text-slate-500 text-xs">No events yet.</p>}
            {keyspaceEvents.map((e, i) => (
              <div key={i} className="flex items-center gap-2 bg-slate-900 rounded px-2 py-1">
                <span className="text-slate-400 text-xs font-mono truncate max-w-32">{e.channel?.replace('__keyspace@0__:', '')}</span>
                <span className={`font-mono text-xs font-bold ${eventColor(e.message)}`}>{e.message}</span>
                <span className="text-slate-600 text-xs ml-auto shrink-0">{new Date(e.ts).toLocaleTimeString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-2">Commands</div>
        {log.map((l, i) => (
          <div key={i} className="mb-1">
            <div className="font-mono text-xs text-violet-300">{l.cmd}</div>
            <div className="font-mono text-xs text-emerald-400 pl-2">→ {l.result}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
