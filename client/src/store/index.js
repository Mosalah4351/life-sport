import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import patientReducer from './slices/patientSlice';
import checkinReducer from './slices/checkinSlice';
import alertReducer from './slices/alertSlice';
import clinicalReducer from './slices/clinicalSlice';
import socketMiddleware from './middleware/socketMiddleware';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    patients: patientReducer,
    checkin: checkinReducer,
    alerts: alertReducer,
    clinical: clinicalReducer,
  },
  middleware: (getDefaultMiddleware) => 
    getDefaultMiddleware().concat(socketMiddleware),
});
