import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import patientReducer from './slices/patientSlice';
import checkinReducer from './slices/checkinSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    patients: patientReducer,
    checkin: checkinReducer,
  },
});
