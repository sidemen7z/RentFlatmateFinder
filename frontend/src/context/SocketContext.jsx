import { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (token && user) {
      const backendUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';

      const newSocket = io(backendUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
      });

      newSocket.on('connect', () => {
        setConnected(true);
        console.log('🔌 Socket connected');
      });

      newSocket.on('disconnect', () => {
        setConnected(false);
        console.log('🔌 Socket disconnected');
      });

      newSocket.on('error', (err) => {
        console.error('Socket error:', err);
      });

      socketRef.current = newSocket;
      setSocket(newSocket);

      return () => {
        newSocket.disconnect();
        socketRef.current = null;
      };
    }
  }, [token, user]);

  const joinConversation = (interestId) => {
    if (socketRef.current) {
      socketRef.current.emit('join_conversation', { interestId });
    }
  };

  const sendMessage = (interestId, content, receiverId) => {
    if (socketRef.current) {
      socketRef.current.emit('send_message', { interestId, content, receiverId });
    }
  };

  const sendTyping = (interestId) => {
    if (socketRef.current) {
      socketRef.current.emit('typing', { interestId });
    }
  };

  const sendStopTyping = (interestId) => {
    if (socketRef.current) {
      socketRef.current.emit('stop_typing', { interestId });
    }
  };

  return (
    <SocketContext.Provider value={{
      socket,
      connected,
      joinConversation,
      sendMessage,
      sendTyping,
      sendStopTyping,
    }}>
      {children}
    </SocketContext.Provider>
  );
}

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
