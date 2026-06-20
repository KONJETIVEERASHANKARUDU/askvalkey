import { useSocket } from '../context/SocketContext.jsx';
import FeedItem from './FeedItem.jsx';

export default function LiveFeed() {
  const { liveEvents } = useSocket();

  return (
    <div className="bg-slate-800 border border-slate-700 rounded-xl flex flex-col overflow-hidden shrink-0" style={{ maxHeight: '260px' }}>
      <div className="px-4 py-2.5 border-b border-slate-700 flex items-center gap-2 shrink-0">
        <span className="font-semibold text-white text-sm">📡 Live Feed</span>
        <span className="text-xs bg-slate-700 text-slate-400 px-1.5 py-0.5 rounded-full">{liveEvents.length}</span>
      </div>
      <div className="overflow-y-auto flex-1">
        {liveEvents.length === 0 ? (
          <div className="text-center text-slate-500 text-xs p-4">Waiting for events…</div>
        ) : (
          liveEvents.map((e, i) => <FeedItem key={i} event={e} />)
        )}
      </div>
    </div>
  );
}
