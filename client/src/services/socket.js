import { io } from 'socket.io-client';

let socket = null;

export const getSocket = (token) => {
  if (socket) return socket;
  
  if (!token) return null;

  const apiUrl = import.meta.env.VITE_API_URL || '/';
  const socketUrl = apiUrl.startsWith('http') ? new URL(apiUrl).origin : '/';

  socket = io(socketUrl, {
    auth: { token },
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
