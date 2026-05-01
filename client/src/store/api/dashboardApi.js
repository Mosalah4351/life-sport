import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getSocket } from '../../services/socket';

export const dashboardApi = createApi({
  reducerPath: 'dashboardApi',
  baseQuery: fetchBaseQuery({
    baseUrl: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
    prepareHeaders: (headers, { getState }) => {
      const token = getState().auth.token || localStorage.getItem('accessToken');
      if (token) {
        headers.set('authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['Dashboard', 'Portal'],
  endpoints: (builder) => ({
    getAdminDashboard: builder.query({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
      async onCacheEntryAdded(arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }) {
        try {
          await cacheDataLoaded;
          
          const token = getState().auth.token || localStorage.getItem('accessToken');
          const socket = getSocket(token);
          
          if (!socket) return;

          const handleCheckIn = (data) => {
            updateCachedData((draft) => {
              // Add new check-in to the top of the list
              if (draft && draft.data && draft.data.checkIns) {
                draft.data.checkIns.unshift(data);
                // Keep only top 50
                if (draft.data.checkIns.length > 50) {
                  draft.data.checkIns.pop();
                }
              }
            });
          };

          const handleAlert = (data) => {
            updateCachedData((draft) => {
              if (draft && draft.data && draft.data.alerts) {
                // Remove existing active alert for this patient/type if it exists (deduplication)
                const index = draft.data.alerts.findIndex(
                  a => a.patientId._id === (data.patientId._id || data.patientId) && a.type === data.type
                );
                if (index !== -1) draft.data.alerts.splice(index, 1);
                
                // Add new alert to top
                draft.data.alerts.unshift(data);
              }
            });
          };

          const handleBalanceUpdate = (data) => {
            updateCachedData((draft) => {
              if (draft && draft.data && draft.data.zeroBalance) {
                const { patientId, newBalance } = data;
                if (newBalance <= 0) {
                  // Add to zero balance list if not already there
                  const exists = draft.data.zeroBalance.some(p => p._id === patientId);
                  if (!exists) {
                    // We don't have the full patient object here, so we might need a refetch 
                    // or just ignore if we want to be strict.
                    // For now, we'll let it be.
                  }
                } else {
                  // Remove from zero balance list if balance is now positive
                  draft.data.zeroBalance = draft.data.zeroBalance.filter(p => p._id !== patientId);
                }
              }
            });
          };

          socket.on('check_in_recorded', handleCheckIn);
          socket.on('alert_created', handleAlert);
          socket.on('balance_updated', handleBalanceUpdate);

          await cacheEntryRemoved;
          
          socket.off('check_in_recorded', handleCheckIn);
          socket.off('alert_created', handleAlert);
          socket.off('balance_updated', handleBalanceUpdate);
        } catch {
          // no-op
        }
      },
    }),
    getPortalData: builder.query({
      query: () => '/portal/me',
      providesTags: ['Portal'],
    }),
  }),
});

export const { 
  useGetAdminDashboardQuery, 
  useGetPortalDataQuery 
} = dashboardApi;
