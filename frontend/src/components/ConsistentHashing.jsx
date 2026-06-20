import { useState, useMemo } from 'react';

// MurmurHash-inspired simple hash for consistent hashing demo
function hash32(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (Math.imul(h, 0x01000193)) >>> 0;
  }
  return h;
}

function buildRing(nodes, virtualNodesPerServer) {
  const ring = [];
  for (const node of nodes) {
    for (let i = 0; i < virtualNodesPerServer; i++) {
      const vKey = `${node.name}#${i}`;
      ring.push({ hash: hash32(vKey), node: node.name, vKey });
    }
  }
  ring.sort((a, b) => a.hash - b.hash);
  return ring;
}

function getNode(ring, key) {
  const h = hash32(key);
  for (const point of ring) {
    if (h <= point.hash) return point.node;
  }
  return ring[0]?.node;
}

const DEFAULT_NODES = [
  { name: 'valkey-1', color: '#8b5cf6' },
  { name: 'valkey-2', color: '#10b981' },
  { name: 'valkey-3', color: '#f59e0b' },
];

const SAMPLE_KEYS = [
  'user:alice', 'user:bob', 'cache:weather', 'session:xyz', 'leaderboard:global',
  'rate:192.168.1.1', 'embed:question_42', 'poll:abc123', 'queue:tasks', 'ad:clicks',
  'history:sess_1', 'agent:memory:sess_2', 'quiz:leaderboard', 'url:shortcode',
  'stats:total_questions',
];

const NODE_COLORS = ['#8b5cf6', '#10b981', '#f59e0b', '#ef4444', '#3b82f6'];

export default function ConsistentHashing() {
  const [nodes, setNodes] = useState(DEFAULT_NODES);
  const [virtualNodes, setVirtualNodes] = useState(3);
  const [testKey, setTestKey] = useState('');
  const [testedKey, setTestedKey] = useState(null);
  const [showAllKeys, setShowAllKeys] = useState(false);
  const [newNodeName, setNewNodeName] = useState('');

  const ring = useMemo(() => buildRing(nodes, virtualNodes), [nodes, virtualNodes]);

  const distribution = useMemo(() => {
    const dist = {};
    nodes.forEach((n) => (dist[n.name] = []));
    for (const key of SAMPLE_KEYS) {
      const node = getNode(ring, key);
      if (dist[node]) dist[node].push(key);
    }
    return dist;
  }, [ring, nodes]);

  const testNode = testedKey ? getNode(ring, testedKey) : null;
  const testNodeColor = nodes.find((n) => n.name === testNode)?.color;

  const addNode = () => {
    const name = newNodeName.trim() || `valkey-${nodes.length + 1}`;
    if (nodes.find((n) => n.name === name)) return;
    setNodes([...nodes, { name, color: NODE_COLORS[nodes.length % NODE_COLORS.length] }]);
    setNewNodeName('');
  };

  const removeNode = (name) => {
    if (nodes.length <= 2) return;
    setNodes(nodes.filter((n) => n.name !== name));
  };

  // Ring arc positions (just for visualization - place vnode points on circle)
  const cx = 140, cy = 140, r = 100;
  const ringPoints = ring.map((point, i) => {
    const angle = (i / ring.length) * 2 * Math.PI - Math.PI / 2;
    return { ...point, x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
  });

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Header */}
      <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
        <div className="text-white font-semibold mb-1">🔵 Consistent Hashing</div>
        <div className="text-slate-400 text-sm">
          Visual demo of how Valkey Cluster distributes keys across nodes.
          Each server gets <span className="text-violet-300 font-mono">N virtual nodes</span> on the hash ring.
          Add/remove servers — watch key redistribution stay minimal.
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-3">
          <div className="text-slate-400 text-xs mb-2">Virtual nodes per server</div>
          <input
            type="range"
            min={1} max={10}
            value={virtualNodes}
            onChange={(e) => setVirtualNodes(Number(e.target.value))}
            className="w-full accent-violet-500"
          />
          <div className="text-white font-bold text-center mt-1">{virtualNodes} × {nodes.length} = {virtualNodes * nodes.length} ring points</div>
        </div>
        <div className="bg-slate-800 rounded-xl border border-slate-700 p-3">
          <div className="text-slate-400 text-xs mb-2">Test key routing</div>
          <input
            value={testKey}
            onChange={(e) => setTestKey(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && setTestedKey(testKey)}
            placeholder="e.g. user:alice"
            className="w-full bg-slate-900 border border-slate-700 text-white rounded px-2 py-1.5 text-sm focus:outline-none focus:border-violet-500 font-mono"
          />
          <button
            onClick={() => setTestedKey(testKey)}
            disabled={!testKey.trim()}
            className="mt-2 w-full py-1 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded text-xs font-semibold transition-colors"
          >
            Find Node →
          </button>
        </div>
      </div>

      {/* Test result */}
      {testedKey && testNode && (
        <div className="rounded-xl border p-3" style={{ borderColor: testNodeColor + '80', background: testNodeColor + '15' }}>
          <div className="text-sm">
            Key <span className="font-mono font-bold text-white">"{testedKey}"</span> routes to{' '}
            <span className="font-bold text-white px-2 py-0.5 rounded" style={{ background: testNodeColor }}>
              {testNode}
            </span>
          </div>
          <div className="text-slate-400 text-xs mt-1">
            hash32("{testedKey}") = {hash32(testedKey).toString(16).toUpperCase().padStart(8, '0')}
          </div>
        </div>
      )}

      {/* Ring visualization */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-4">
        <div className="text-slate-400 text-xs font-semibold uppercase mb-3">Hash Ring (0x00000000 → 0xFFFFFFFF)</div>
        <div className="flex justify-center">
          <svg width={280} height={280} viewBox="0 0 280 280">
            {/* Ring circle */}
            <circle cx={cx} cy={cy} r={r} fill="none" stroke="#334155" strokeWidth={2} />
            {/* Range arcs per node */}
            {ring.map((point, i) => {
              const next = ring[(i + 1) % ring.length];
              const startAngle = (i / ring.length) * 2 * Math.PI - Math.PI / 2;
              const endAngle = ((i + 1) / ring.length) * 2 * Math.PI - Math.PI / 2;
              const nodeColor = nodes.find((n) => n.name === point.node)?.color || '#888';
              const x1 = cx + r * Math.cos(startAngle);
              const y1 = cy + r * Math.sin(startAngle);
              const x2 = cx + r * Math.cos(endAngle);
              const y2 = cy + r * Math.sin(endAngle);
              const large = (endAngle - startAngle) > Math.PI ? 1 : 0;
              return (
                <path
                  key={i}
                  d={`M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} Z`}
                  fill={nodeColor}
                  opacity={0.15}
                />
              );
            })}
            {/* Virtual node dots */}
            {ringPoints.map((point, i) => {
              const nodeColor = nodes.find((n) => n.name === point.node)?.color || '#888';
              return (
                <circle
                  key={i}
                  cx={point.x}
                  cy={point.y}
                  r={5}
                  fill={nodeColor}
                  stroke="#1e293b"
                  strokeWidth={1.5}
                >
                  <title>{point.vKey} ({point.hash.toString(16)})</title>
                </circle>
              );
            })}
            {/* Center label */}
            <text x={cx} y={cy - 10} textAnchor="middle" fill="#94a3b8" fontSize={10}>Hash Ring</text>
            <text x={cx} y={cy + 8} textAnchor="middle" fill="#64748b" fontSize={9}>{ring.length} virtual nodes</text>
          </svg>
        </div>
        {/* Legend */}
        <div className="flex flex-wrap gap-3 justify-center mt-2">
          {nodes.map((n) => (
            <div key={n.name} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full" style={{ background: n.color }} />
              <span className="text-slate-300 text-xs font-mono">{n.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Add / remove nodes */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 p-3 flex gap-2">
        <input
          value={newNodeName}
          onChange={(e) => setNewNodeName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addNode()}
          placeholder="New node name (optional)"
          className="flex-1 bg-slate-900 border border-slate-700 text-white rounded px-3 py-2 text-sm focus:outline-none focus:border-violet-500"
        />
        <button
          onClick={addNode}
          disabled={nodes.length >= 5}
          className="px-3 py-2 bg-emerald-700 hover:bg-emerald-600 disabled:opacity-40 text-white rounded text-sm font-semibold transition-colors"
        >
          + Add Node
        </button>
        {nodes.length > 2 && nodes.map((n) => (
          <button
            key={n.name}
            onClick={() => removeNode(n.name)}
            className="px-3 py-2 bg-red-950 hover:bg-red-900 text-red-400 rounded text-xs transition-colors"
            style={{ borderLeft: `3px solid ${n.color}` }}
          >
            – {n.name}
          </button>
        ))}
      </div>

      {/* Key distribution */}
      <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
        <div className="px-4 py-2 border-b border-slate-700 flex items-center justify-between">
          <span className="text-slate-400 text-xs font-semibold uppercase">Key Distribution ({SAMPLE_KEYS.length} sample keys)</span>
          <button onClick={() => setShowAllKeys((v) => !v)} className="text-slate-500 hover:text-white text-xs">
            {showAllKeys ? 'Collapse' : 'Expand keys'}
          </button>
        </div>
        <div className="p-4 flex flex-col gap-3">
          {nodes.map((node) => {
            const keys = distribution[node.name] || [];
            const pct = Math.round((keys.length / SAMPLE_KEYS.length) * 100);
            return (
              <div key={node.name}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ background: node.color }} />
                    <span className="text-white text-sm font-mono">{node.name}</span>
                  </div>
                  <span className="text-slate-400 text-sm">{keys.length} keys ({pct}%)</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden mb-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-700"
                    style={{ width: `${pct}%`, background: node.color }}
                  />
                </div>
                {showAllKeys && keys.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {keys.map((k) => (
                      <span key={k} className="font-mono text-xs px-1.5 py-0.5 rounded bg-slate-700 text-slate-300">{k}</span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
