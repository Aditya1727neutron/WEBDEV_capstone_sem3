import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const s = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
    });

    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    setSocket(s);

    return () => {
      s.disconnect();
    };
  }, []);

  const joinDoctorQueue = useCallback(
    (doctorId, date) => {
      if (!socket || !doctorId) return;
      socket.emit('joinDoctorQueue', { doctorId, date });
    },
    [socket]
  );

  const leaveDoctorQueue = useCallback(
    (doctorId, date) => {
      if (!socket || !doctorId) return;
      socket.emit('leaveDoctorQueue', { doctorId, date });
    },
    [socket]
  );

  const subscribeQueueUpdates = useCallback(
    (handler) => {
      if (!socket) return () => {};
      socket.on('queueUpdated', handler);
      return () => {
        socket.off('queueUpdated', handler);
      };
    },
    [socket]
  );

  return (
    <SocketContext.Provider
      value={{
        socket,
        connected,
        joinDoctorQueue,
        leaveDoctorQueue,
        subscribeQueueUpdates,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
}
