import { io } from 'socket.io-client';
import { alertReceived, fetchCatchupAlerts } from '../slices/alertSlice';
import { logout } from '../slices/authSlice';

const socketMiddleware = (store) => {
  let socket = null;

  return (next) => (action) => {
    switch (action.type) {
      case 'socket/connect': {
        if (socket) {
          socket.disconnect();
        }

        const token = store.getState().auth.token;
        if (!token) break;

        const apiUrl = import.meta.env.VITE_API_URL || '/';
        // Extract origin to avoid connecting to an invalid namespace (e.g. /api)
        const socketUrl = apiUrl.startsWith('http') ? new URL(apiUrl).origin : '/';

        socket = io(socketUrl, {
          auth: { token },
          reconnection: true,
          reconnectionAttempts: Infinity,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          randomizationFactor: 0.5
        });

        socket.on('connect', () => {
          console.log('[Socket.IO] Connected');
          if (socket.recovered) {
            console.log('[Socket.IO] Connection recovered');
          } else {
            // Full resync: fetch alerts since last seen
            store.dispatch(fetchCatchupAlerts());
          }
          store.dispatch({ type: 'socket/connected' });
        });

        socket.on('alert:clinical', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'clinical', _id: `temp-${Date.now()}` }));
        });

        socket.on('alert:doctorNote', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'doctor_note', _id: `temp-${Date.now()}` }));
        });

        socket.on('alert:absence', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'absence', _id: `temp-${Date.now()}` }));
        });

        socket.on('alert:low_balance', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'low_balance', _id: `temp-${Date.now()}` }));
        });

        socket.on('alert:zero_balance', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'zero_balance', _id: `temp-${Date.now()}` }));
        });

        socket.on('disconnect', () => {
          console.log('[Socket.IO] Disconnected');
          store.dispatch({ type: 'socket/disconnected' });
        });

        socket.on('connect_error', (err) => {
          console.error('[Socket.IO] Connection Error:', err.message);
          if (err.message === 'Invalid token' || err.message === 'Authentication required') {
            store.dispatch(logout());
          }
        });
        break;
      }

      case 'socket/disconnect':
        if (socket) {
          socket.disconnect();
          socket = null;
        }
        break;
        
      default:
        break;
    }

    return next(action);
  };
};

export default socketMiddleware;
