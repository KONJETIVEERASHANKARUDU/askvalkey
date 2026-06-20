import { useState, useEffect } from 'react';

export default function PubsubStats() {
  const [channels, setChannels] = useState(null);
  const [numsub, setNumsub] = useState(null);
  const [numpat, setNumpat] = useState(null);
  const [shardCh, setShardCh] = useState(null);
  const [publishResult, setPublishResult] = useState(null);
  const [pattern, setPattern] = useState('*');
  const [pubChan, setPubChan] = useState('askvalkey:events');
  const [pubMsg, setPubMsg] = useState('hello from pubsub-stats');
  const [loading, setLoading] = useState('');

  const KNOWN_CHANNELS = ['askvalkey:events', 'askvalkey:chat', 'askvalkey:notifications', 'askvalkey:leaderboard'];

  const fetchAll = async () => {
    await Promise.all([getChannels(), getNumsub(), getNumpat(), getShardChannels()]);
  };

  useEffect(() => { fetchAll(); }, []);

  const getChannels = async () => {
    const r = await fetch(`/api/pubsub-stats/channels?pattern=${encodeURIComponent(pattern)}`);
    setChannels(await r.json());
  };

  const getNumsub = async () => {
    const r = await fetch('/api/pubsub-stats/numsub', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channels: KNOWN_CHANNELS }),
    });
    setNumsub(await r.json());
  };

  const getNumpat = async () => {
    const r = await fetch('/api/pubsub-stats/numpat');
    setNumpat(await r.json());
  };

  const getShardChannels = async () => {
    const r = await fetch('/api/pubsub-stats/shardchannels?pattern=*');
    setShardCh(await r.json());
  };

  const publish = async () => {
    setLoading('pub');
    const r = await fetch('/api/pubsub-stats/publish-test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: pubChan, message: pubMsg }),
    });
    setPublishResult(await r.json());
    setLoading('');
    setTimeout(fetchAll, 300);
  };

  return (
    <div className="space-y-6 text-white">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-orange-400">📊 PUBSUB Stats</h2>
        <span className="text-xs text-slate-400">PUBSUB CHANNELS · NUMSUB · NUMPAT · SHARDCHANNELS</span>
      </div>

      {/* Summary stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
          <p className="text-xs text-slate-400 mb-1">Active Channels</p>
          <p className="text-3xl font-bold text-orange-300">{channels?.count ?? '…'}</p>
          <p className="text-xs text-slate-500 mt-1">PUBSUB CHANNELS</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
          <p className="text-xs text-slate-400 mb-1">Pattern Subs</p>
          <p className="text-3xl font-bold text-yellow-300">{numpat?.patternSubscriptions ?? '…'}</p>
          <p className="text-xs text-slate-500 mt-1">PUBSUB NUMPAT</p>
        </div>
        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 text-center">
          <p className="text-xs text-slate-400 mb-1">Shard Channels</p>
          <p className="text-3xl font-bold text-blue-300">{shardCh?.count ?? '…'}</p>
          <p className="text-xs text-slate-500 mt-1">PUBSUB SHARDCHANNELS</p>
        </div>
      </div>

      {/* PUBSUB CHANNELS with pattern */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-orange-300">PUBSUB CHANNELS</h3>
        <div className="flex gap-2">
          <input value={pattern} onChange={e=>setPattern(e.target.value)} placeholder="pattern e.g. askvalkey:*" className="flex-1 bg-slate-700 rounded px-3 py-1 text-sm font-mono"/>
          <button onClick={getChannels} className="px-4 py-1 bg-orange-600 hover:bg-orange-500 rounded text-sm font-semibold">Search</button>
        </div>
        {channels?.channels?.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {channels.channels.map(c => (
              <span key={c} className="px-3 py-1 bg-slate-700 rounded-full text-xs text-orange-300 font-mono">{c}</span>
            ))}
          </div>
        ) : (
          <p className="text-sm text-slate-500">No active channels matching pattern</p>
        )}
      </div>

      {/* PUBSUB NUMSUB */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-green-300">PUBSUB NUMSUB — Subscriber Counts</h3>
        <button onClick={getNumsub} className="px-4 py-2 bg-green-600 hover:bg-green-500 rounded-lg text-sm font-semibold">Refresh</button>
        {numsub?.counts && (
          <div className="space-y-2">
            {Object.entries(numsub.counts).map(([ch, count]) => (
              <div key={ch} className="flex items-center gap-3">
                <span className="font-mono text-xs text-slate-400 w-48 truncate">{ch}</span>
                <div className="flex-1 bg-slate-700 rounded-full h-3">
                  <div className="bg-green-500 h-3 rounded-full" style={{ width: `${Math.min(100, count * 33)}%` }} />
                </div>
                <span className="text-green-300 font-bold w-6 text-right">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* PUBLISH test */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700 space-y-3">
        <h3 className="font-semibold text-pink-300">PUBLISH — Test Message</h3>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-slate-400">Channel</label>
            <input value={pubChan} onChange={e=>setPubChan(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm font-mono"/>
          </div>
          <div>
            <label className="text-xs text-slate-400">Message</label>
            <input value={pubMsg} onChange={e=>setPubMsg(e.target.value)} className="w-full mt-1 bg-slate-700 rounded px-2 py-1 text-sm"/>
          </div>
        </div>
        <button onClick={publish} disabled={loading==='pub'} className="px-4 py-2 bg-pink-600 hover:bg-pink-500 rounded-lg font-semibold text-sm">
          {loading==='pub' ? 'Publishing…' : 'PUBLISH'}
        </button>
        {publishResult && (
          <div className="bg-slate-900 rounded p-2 text-sm">
            <span className="text-slate-400">Receivers: </span>
            <span className="text-pink-300 font-bold">{publishResult.receivers}</span>
            <span className="text-slate-500 ml-3 text-xs">→ {publishResult.channel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
