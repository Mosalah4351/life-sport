import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { getSocket } from '../../services/socket';


const setupRealtimeDashboard = async (arg, { updateCachedData, cacheDataLoaded, cacheEntryRemoved, getState }, role = 'admin') => {
  try {
    await cacheDataLoaded;
    
    const token = getState().auth.token || localStorage.getItem('accessToken');
    const socket = getSocket(token);
    
    if (!socket) return;

    const handleCheckIn = (data) => {
      updateCachedData((draft) => {
        if (draft && draft.checkIns) {
          draft.checkIns.unshift(data);
          if (draft.checkIns.length > 50) draft.checkIns.pop();
        }
      });
    };

    const handleAlert = (data) => {
      updateCachedData((draft) => {
        if (draft && draft.alerts) {
          const patientId = data.patientId?._id || data.patientId;
          const index = draft.alerts.findIndex(
            a => (a.patientId?._id || a.patientId) === patientId && a.type === data.type
          );
          if (index !== -1) draft.alerts.splice(index, 1);
          draft.alerts.unshift(data);
        }
      });
    };

    const handleBalanceUpdate = (data) => {
      updateCachedData((draft) => {
        const { patientId, newBalance } = data;
        if (draft && draft.checkIns) {
          draft.checkIns.forEach(ci => {
            const pId = ci.patientId?._id || ci.patientId;
            if (pId === patientId) {
              if (ci.patientId) ci.patientId.sessionBalance = newBalance;
              if (ci.sessionBalance !== undefined) ci.sessionBalance = newBalance;
            }
          });
        }
        if (draft && draft.refillQueue) {
          if (newBalance > 0) {
            draft.refillQueue = draft.refillQueue.filter(p => (p._id || p.patientId) !== patientId);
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
};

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
  tagTypes: ['Dashboard', 'Portal', 'CheckinHistory'],
  endpoints: (builder) => ({
    getAdminDashboard: builder.query({
      query: () => '/dashboard',
      providesTags: ['Dashboard'],
      onCacheEntryAdded: (arg, api) => setupRealtimeDashboard(arg, api, 'admin'),
    }),
    getPhysioDashboard: builder.query({
      query: () => '/dashboard/physio',
      providesTags: ['Dashboard'],
      onCacheEntryAdded: (arg, api) => setupRealtimeDashboard(arg, api, 'physio'),
    }),
    getPortalData: builder.query({
      query: () => '/portal/me',
      providesTags: ['Portal'],
    }),
    getCheckinHistory: builder.query({
      query: ({ page = 1, limit = 20, filter }) => {
        let url = `/checkins/history?page=${page}&limit=${limit}`;
        if (filter) url += `&filter=${filter}`;
        return url;
      },
      providesTags: ['CheckinHistory'],
    }),
  }),
});

export const { 
  useGetAdminDashboardQuery, 
  useGetPhysioDashboardQuery,
  useGetPortalDataQuery,
  useGetCheckinHistoryQuery
} = dashboardApi;
