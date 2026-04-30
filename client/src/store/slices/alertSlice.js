import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../../services/api';

// Fetch missed/catchup alerts
export const fetchCatchupAlerts = createAsyncThunk(
  'alerts/fetchCatchup',
  async (_, { rejectWithValue }) => {
    try {
      // Assuming we fetch active alerts
      const response = await api.get('/api/alerts', { params: { status: 'active' } });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to fetch alerts');
    }
  }
);

// Acknowledge alert
export const acknowledgeAlert = createAsyncThunk(
  'alerts/acknowledge',
  async (alertId, { rejectWithValue }) => {
    try {
      const response = await api.put(`/api/alerts/${alertId}/acknowledge`);
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to acknowledge alert');
    }
  }
);

// Resolve alert
export const resolveAlert = createAsyncThunk(
  'alerts/resolve',
  async ({ alertId, action }, { rejectWithValue }) => {
    try {
      const response = await api.put(`/api/alerts/${alertId}/resolve`, { action });
      return response.data.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.error || 'Failed to resolve alert');
    }
  }
);

const initialState = {
  items: [],
  unreadCount: 0,
  loading: false,
  error: null,
};

const alertSlice = createSlice({
  name: 'alerts',
  initialState,
  reducers: {
    alertReceived: (state, action) => {
      // Prepend the new alert, avoiding duplicates if possible
      const existingIndex = state.items.findIndex(
        (a) => a.type === action.payload.type && a.patientId === action.payload.patientId
      );
      
      if (existingIndex >= 0) {
        state.items[existingIndex] = { ...state.items[existingIndex], ...action.payload };
      } else {
        state.items.unshift(action.payload);
        state.unreadCount += 1;
      }
    },
    markAlertsRead: (state) => {
      state.unreadCount = 0;
    },
    clearAlerts: (state) => {
      state.items = [];
      state.unreadCount = 0;
      state.loading = false;
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatchupAlerts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCatchupAlerts.fulfilled, (state, action) => {
        state.loading = false;
        // Merge with existing avoiding duplicates
        const newItems = [...action.payload];
        // Calculate newly added items to increment unreadCount
        const currentIds = new Set(state.items.map(i => i._id));
        const newlyAdded = newItems.filter(i => !currentIds.has(i._id));
        
        state.items = action.payload; // Usually replace, since catchup returns current state
        state.unreadCount += newlyAdded.length;
      })
      .addCase(fetchCatchupAlerts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(acknowledgeAlert.fulfilled, (state, action) => {
        const index = state.items.findIndex(a => a._id === action.payload._id);
        if (index !== -1) {
          state.items[index].status = 'acknowledged';
        }
      })
      .addCase(resolveAlert.fulfilled, (state, action) => {
        // Remove resolved alert from the active items list
        state.items = state.items.filter(a => a._id !== action.payload._id);
      });
  }
});

export const { alertReceived, markAlertsRead, clearAlerts } = alertSlice.actions;
export default alertSlice.reducer;
