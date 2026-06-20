import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

function getSessionId() {
  let id = localStorage.getItem('askvalkey_session');
  if (!id) {
    id = 'sess_' + crypto.randomUUID().replace(/-/g, '').slice(0, 16);
    localStorage.setItem('askvalkey_session', id);
  }
  return id;
}

export function SocketProvider({ children }) {
  const [isConnected, setIsConnected] = useState(false);
  const [liveEvents, setLiveEvents] = useState([]);
  const [stats, setStats] = useState({ totalQuestions: 0, cacheHits: 0, aiCalls: 0, hitRate: 0, costSaved: 0, avgResponseTime: { cache: 0, ai: 0 } });
  const [leaderboard, setLeaderboard] = useState([]);
  const [sessionId] = useState(getSessionId);
  const socketRef = useRef(null);

  useEffect(() => {
    // Connect via Vite proxy (/socket.io → localhost:3001)
    const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'] });
    socketRef.current = socket;

    socket.on('connect', () => {
      setIsConnected(true);
      socket.emit('join', { sessionId });
    });
    socket.on('disconnect', () => setIsConnected(false));

    socket.on('live_event', (event) => {
      setLiveEvents((prev) => [event, ...prev].slice(0, 20));
    });

    socket.on('stats_update', (data) => {
      setStats((prev) => ({ ...prev, ...data }));
    });

    socket.on('leaderboard_update', ({ leaderboard: lb }) => {
      setLeaderboard(lb);
    });

    // Initial data fetch
    fetch('/api/stats').then((r) => r.json()).then(setStats).catch(() => {});
    fetch('/api/leaderboard').then((r) => r.json()).then((d) => setLeaderboard(d.leaderboard || [])).catch(() => {});

    return () => socket.disconnect();
  }, [sessionId]);

  return (
    <SocketContext.Provider value={{ socket: socketRef.current, isConnected, liveEvents, stats, leaderboard, sessionId }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  return useContext(SocketContext);
}
