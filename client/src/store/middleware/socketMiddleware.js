import { getSocket, disconnectSocket } from '../../services/socket';
import { alertReceived, fetchCatchupAlerts } from '../slices/alertSlice';
import { logout } from '../slices/authSlice';
import checkinService from '../../services/checkinService';

const socketMiddleware = (store) => {
  let onlineHandler = null;

  return (next) => (action) => {
    switch (action.type) {
      case 'socket/connect': {
        const token = store.getState().auth.token;
        if (!token) break;

        const socket = getSocket(token);
        if (!socket) break;

        onlineHandler = () => {
          checkinService.syncQueue().catch(() => {});
        };
        window.addEventListener('online', onlineHandler);

        socket.on('connect', () => {
          console.log('[Socket.IO] Connected');
          if (socket.recovered) {
            console.log('[Socket.IO] Connection recovered');
          } else {
            // Full resync: fetch alerts since last seen
            store.dispatch(fetchCatchupAlerts());
          }
          store.dispatch({ type: 'socket/connected' });

        checkinService.syncQueue().catch(() => {});
        });

        socket.on('alert:clinical', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'clinical', _id: crypto.randomUUID() }));
        });

        socket.on('alert:doctorNote', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'doctor_note', _id: crypto.randomUUID() }));
        });

        socket.on('alert:absence', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'absence', _id: crypto.randomUUID() }));
        });

        socket.on('alert:low_balance', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'low_balance', _id: crypto.randomUUID() }));
        });

        socket.on('alert:zero_balance', (data) => {
          store.dispatch(alertReceived({ ...data, type: 'zero_balance', _id: crypto.randomUUID() }));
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
        if (onlineHandler) {
          window.removeEventListener('online', onlineHandler);
          onlineHandler = null;
        }
        disconnectSocket();
        break;
        
      default:
        break;
    }

    return next(action);
  };
};

export default socketMiddleware;
