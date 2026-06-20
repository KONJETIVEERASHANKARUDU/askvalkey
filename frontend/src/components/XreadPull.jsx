import { useState } from 'react';

export default function XreadPull() {
  const [seeded, setSeeded] = useState(false);
  const [streams, setStreams] = useState([]);
  const [readResult, setReadResult] = useState(null);
  const [rangeResult, setRangeResult] = useState(null);
  const [loading, setLoading] = useState('');
  const [selectedStreams, setSelectedStreams] = useState(['xrd:events']);
  const [count, setCount] = useState(5);
  const [rangeStream, setRangeStream] = useState('xrd:events');

  const AVAILABLE_STREAMS = ['xrd:events', 'xrd:sensors', 'xrd:logs'];
  const STREAM_COLORS = { 'xrd:events': 'text-blue-300', 'xrd:sensors': 'text-green-300', 'xrd:logs': 'text-orange-300' };

  const seed = async () => {
    setLoading('seed');
    const r = await fetch('/api/xread/seed', { method: 'POST' });
    const d = await r.json();
    setSeeded(d.ok);
    if (d.streams) setStreams(Object.entries(d.streams).map(([k,v])=>({key:k,len:v})));
    setLoading('');
  };

  const fetchStreams = async () => {
    const r = await fetch('/api/xread/streams');
    const d = await r.json();
    if (d.streams) setStreams(d.streams);
  };

  const xread = async () => {
    setLoading('read');
    const r = await fetch('/api/xread/read', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        streams: selectedStreams,
        ids: selectedStreams.map(() => '0'),
        count: Number(count),
      }),
    });
    setReadResult(await r.json());
    setLoading('');
  };

  const xreadLatest = async () => {
    setLoading('latest');
    const r = await fetch('/api/xread/read-latest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ stream: selectedStreams[0], count: Number(count) }),
    });
    setReadResult(await r.json());
    setLoading('');
  };

  const xrange = async () => {
    setLoading('range');
    const r = await fetch(`/api/xread/range?stream=${rangeStream}&count=${count}`);
    setRangeResult(await r.json());
    setLoading('');
  };

  const toggleStream = (s) => {
    setSelectedStreams(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    );
  };

  const renderEntry = (entry, color) => (
    <div key={entry.id} className="bg-slate-700/50 rounded-lg p-2">
      <p className={`font-mono text-xs ${color} mb-1`}>{entry.id}</p>
      <div className="flex flex-wrap gap-2">
        {Object.entries(entry.data).map(([k,v]) => (
          <span key={k} className="text-xs bg-slate-600 rounded px-2 py-0.5">
            <span className="text-slate-400">{k}=</span><span className="text-slate-200">{v}</span>
          </span>
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-blue-400">📥 XREAD — Stream Pull</h2>
        <span className="text-xs text-slate-400">XREAD · XREAD multi-stream · XRANGE</span>
      </div>

      {/* Seed + stream stats */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <div className="flex gap-3 items-center flex-wrap">
          <button onClick={seed} disabled={loading==='seed'} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold text-sm">
            {loading==='seed' ? 'Seeding…' : '🌱 Seed 3 Streams'}
          </button>
          <button onClick={fetchStreams} className="px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-lg text-sm font-semibold">
            🔄 Refresh
          </button>
        </div>
        {streams.length > 0 && (
          <div className="flex gap-4">
            {streams.map(s => (
              <div key={s.key} className="bg-slate-700 rounded-lg px-4 py-2 text-center">
                <p className={`font-mono text-xs ${STREAM_COLORS[s.key] || 'text-slate-300'}`}>{s.key}</p>
                <p className="text-xl font-bold text-white">{s.len}</p>
                <p className="text-xs text-slate-500">entries</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* XREAD multi-stream */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-4">
        <h3 className="font-semibold text-blue-300">XREAD — Multi-Stream Pull</h3>
        <div className="flex gap-3 items-center flex-wrap">
          <span className="text-sm text-slate-400">Streams:</span>
          {AVAILABLE_STREAMS.map(s => (
            <button key={s} onClick={() => toggleStream(s)}
              className={`px-3 py-1 rounded font-mono text-xs ${selectedStreams.includes(s) ? 'bg-blue-700 text-blue-200' : 'bg-slate-700 text-slate-400'}`}>
              {s}
            </button>
          ))}
          <span className="text-sm text-slate-400 ml-4">COUNT:</span>
          <input type="number" value={count} onChange={e=>setCount(e.target.value)} className="w-16 bg-slate-700 rounded px-2 py-1 text-sm"/>
        </div>
        <div className="flex gap-3">
          <button onClick={xread} disabled={loading==='read' || selectedStreams.length===0} className="px-4 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg font-semibold text-sm">
            {loading==='read' ? 'Reading…' : 'XREAD from 0'}
          </button>
          <button onClick={xreadLatest} disabled={loading==='latest'} className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg font-semibold text-sm">
            {loading==='latest' ? '…' : 'XREAD latest +append'}
          </button>
        </div>

        {readResult?.streams && (
          <div className="space-y-4">
            {readResult.streams.map(s => (
              <div key={s.stream}>
                <p className={`font-mono text-sm font-semibold mb-2 ${STREAM_COLORS[s.stream]}`}>{s.stream}</p>
                <div className="space-y-1">
                  {s.entries.map(e => renderEntry(e, STREAM_COLORS[s.stream]))}
                </div>
              </div>
            ))}
          </div>
        )}
        {readResult?.entries && (
          <div className="space-y-1">
            <p className="text-xs text-slate-400 mb-1">Latest entries in {readResult.stream}:</p>
            {readResult.entries.map(e => renderEntry(e, STREAM_COLORS[readResult.stream] || 'text-blue-300'))}
          </div>
        )}
      </div>

      {/* XRANGE */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-green-300">XRANGE — Time-Range Scan</h3>
        <div className="flex gap-3 items-center flex-wrap">
          <select value={rangeStream} onChange={e=>setRangeStream(e.target.value)} className="bg-slate-700 rounded px-3 py-1 text-sm font-mono">
            {AVAILABLE_STREAMS.map(s => <option key={s}>{s}</option>)}
          </select>
          <button onClick={xrange} disabled={loading==='range'} className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg font-semibold text-sm">
            {loading==='range' ? '…' : 'XRANGE - +'}
          </button>
        </div>
        {rangeResult?.entries && (
          <div className="space-y-1 max-h-64 overflow-y-auto">
            {rangeResult.entries.map(e => renderEntry(e, STREAM_COLORS[rangeResult.stream] || 'text-green-300'))}
          </div>
        )}
      </div>

      {/* Explainer */}
      <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
        <h3 className="font-semibold text-slate-300 mb-2">XREAD vs XREADGROUP</h3>
        <div className="grid grid-cols-2 gap-4 text-xs text-slate-400">
          <div>
            <p className="text-blue-300 font-semibold mb-1">XREAD (this tab)</p>
            <p>Simple consumer pull. No acknowledgement. Re-reads from any ID. Good for fans/broadcast.</p>
          </div>
          <div>
            <p className="text-purple-300 font-semibold mb-1">XREADGROUP</p>
            <p>Consumer group delivery. Tracks pending messages, requires XACK. Reliable work queues.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
