import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import checkinService from '../../services/checkinService';
import offlineQueue from '../../services/offlineQueue';

export const performCheckin = createAsyncThunk(
  'checkin/perform',
  async ({ patientId, method, override }, { rejectWithValue }) => {
    try {
      return await checkinService.checkIn(patientId, method, override);
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const syncOfflineQueue = createAsyncThunk(
  'checkin/sync',
  async (_, { rejectWithValue }) => {
    try {
      return await checkinService.syncQueue();
    } catch (e) {
      return rejectWithValue(e);
    }
  }
);

export const fetchPendingCount = createAsyncThunk(
  'checkin/fetchPendingCount',
  async () => {
    return await offlineQueue.getCount();
  }
);

const checkinSlice = createSlice({
  name: 'checkin',
  initialState: {
    status: 'idle', // idle | loading | success | warn | blocked | queued
    currentPatient: null,
    attendance: null,
    warnings: [],
    pendingSyncCount: 0,
    error: null,
    isSyncing: false,
  },
  reducers: {
    resetCheckin: (state) => {
      state.status = 'idle';
      state.currentPatient = null;
      state.attendance = null;
      state.warnings = [];
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Perform Checkin
      .addCase(performCheckin.pending, (state) => {
        state.status = 'loading';
        state.error = null;
      })
      .addCase(performCheckin.fulfilled, (state, action) => {
        const { status, patient, attendance, conditions, reason } = action.payload;
        state.status = status;
        state.currentPatient = patient;
        state.attendance = attendance || null;
        state.warnings = conditions || [];
        
        if (status === 'blocked') {
          state.error = { reason };
        } else if (status === 'queued') {
          state.pendingSyncCount += 1;
        }
      })
      .addCase(performCheckin.rejected, (state, action) => {
        state.status = 'error';
        state.error = action.payload;
      })
      
      // Sync Queue
      .addCase(syncOfflineQueue.pending, (state) => {
        state.isSyncing = true;
      })
      .addCase(syncOfflineQueue.fulfilled, (state) => {
        state.isSyncing = false;
      })
      .addCase(syncOfflineQueue.rejected, (state) => {
        state.isSyncing = false;
      })
      
      // Pending Count
      .addCase(fetchPendingCount.fulfilled, (state, action) => {
        state.pendingSyncCount = action.payload;
      });
  },
});

export const { resetCheckin, clearError } = checkinSlice.actions;
export default checkinSlice.reducer;
