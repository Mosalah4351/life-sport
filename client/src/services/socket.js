import { io } from 'socket.io-client';

let socket = null;
let socketToken = null;

export const getSocket = (token) => {
  if (!token) return null;

  if (socket && socketToken !== token) {
    socket.auth = { token };
    socketToken = token;
    if (socket.connected) {
      socket.disconnect().connect();
    }
    return socket;
  }

  if (socket) return socket;
  
  const apiUrl = import.meta.env.VITE_API_URL || '/';
  const socketUrl = apiUrl.startsWith('http') ? new URL(apiUrl).origin : '/';
  socketToken = token;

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
    socketToken = null;
  }
};
