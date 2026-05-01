# Phase 7 Research: Dashboard & Patient Portal

## Standard Stack
- **Mongoose Aggregation Pipeline**: Use `Model.aggregate()` for generating the billing summaries dynamically.
- **Redux Toolkit (RTK) Query**: Use `createApi` and `injectEndpoints` to define the `GET /api/dashboard` and `GET /api/portal/me` endpoints.
- **RTK Query Optimistic Updates / Cache Patching**: Use `api.util.updateQueryData` to apply Socket.IO events (like new check-ins or alerts) directly to the cached dashboard state.
- **Tailwind CSS 3**: Use flex/grid utilities (`flex-col`, `gap-y-4`) to build the unified, vertical-stack layouts for both the Admin Dashboard and the Patient Portal.

## Architecture Patterns
- **Backend - Unified Dashboard Controller**: Instead of the frontend making 5 different API calls, create a single `DashboardController.getAdminDashboard` function. This controller will use `Promise.all` to fetch check-ins, active alerts, zero-balance patients, and execute the billing aggregation simultaneously.
- **Backend - Secure Portal Endpoint**: Create a `PatientPortalController.getPortalData` endpoint that relies **strictly** on `req.user.id` (extracted from the JWT) to fetch the patient's specific data. Never accept the patient ID as a URL parameter for read-only portal access.
- **Frontend - Priority Stack UI**: Implement the Admin Dashboard using a mobile-first, single-column vertical stack. Alerts and critical warnings at the top, followed by operational tasks (today's check-ins), and analytical data (billing) at the bottom.
- **Frontend - Socket Cache Synchronization**: The central dashboard component should subscribe to Socket.IO events. When an event fires (e.g., `check_in_recorded`, `alert_created`), dispatch an action to manually patch the RTK Query cache for the `getAdminDashboard` query, preventing the need for a full page reload or full refetch.

## Don't Hand-Roll
- **Do not hand-roll complex JS array reductions for billing**: Never fetch all company contracts and check-ins into Node.js memory and use `.reduce()` to calculate the billing summary. Use MongoDB's `$group` and `$lookup` aggregation stages.
- **Do not hand-roll state synchronization**: Never store the dashboard data in local component state (`useState`) and try to manage it manually. Let RTK Query own the data and use its built-in `updateQueryData` to apply real-time socket patches.
- **Do not hand-roll layout masonry or complex grids**: For the priority stack, rely on standard Tailwind CSS `flex flex-col gap-4`.

## Common Pitfalls
- **Over-fetching in the Patient Portal**: For `PRTL-03` (attendance history), do not send the entire check-in history if it's massive. Either limit to the most recent (e.g., 10-20 records) or implement pagination.
- **N+1 Queries in Dashboard**: Fetching active alerts, then fetching the associated patient details for each alert one by one will bottleneck the dashboard. Always use `.populate('patient')` in Mongoose queries.
- **Timezone Mismatches**: When filtering "Today's Checkins", ensure the start and end of the day are calculated using the `Africa/Cairo` timezone, matching the check-in timestamps.
- **Race Conditions in RTK Cache Patches**: If multiple socket events arrive simultaneously, RTK Query cache updates might conflict if not using the draft properly. Ensure `updateQueryData` uses the immutable draft provided by Immer correctly.
- **Insecure Portal Endpoints**: Accidentally allowing `GET /api/portal/:patientId` where a patient could swap IDs and see someone else's balance. Always use the token's embedded ID.

## Code Examples

### 1. Unified Dashboard Controller (Backend)
```javascript
exports.getAdminDashboard = async (req, res) => {
  try {
    // Start of day in Cairo time
    const startOfDay = moment.tz('Africa/Cairo').startOf('day').toDate();
    
    // Execute all queries concurrently for performance
    const [checkIns, alerts, zeroBalance, billingSummary] = await Promise.all([
      Attendance.find({ timestamp: { $gte: startOfDay } }).populate('patient', 'name phone'),
      Alert.find({ status: 'active' }).populate('patient', 'name'),
      Patient.find({ sessionBalance: 0, status: 'active' }).select('name phone lastCheckIn'),
      Company.aggregate([
        // Example Aggregation: Match active contracts, lookup check-ins, sum costs
        // Actual implementation will depend on schema details
      ])
    ]);

    res.status(200).json({
      success: true,
      data: { checkIns, alerts, zeroBalance, billingSummary }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
```

### 2. Secure Portal Controller (Backend)
```javascript
exports.getPortalData = async (req, res) => {
  try {
    // req.user.id MUST be set by the requireAuth/jwt validation middleware
    const patientId = req.user.id; 
    
    const patient = await Patient.findById(patientId)
      .populate('treatmentProgram')
      .populate('activeNotes'); // Only fetch what the patient is allowed to see

    if (!patient) return res.status(404).json({ success: false, message: 'Patient not found' });

    const attendanceHistory = await Attendance.find({ patient: patientId })
      .sort({ timestamp: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      data: {
        profile: patient,
        attendance: attendanceHistory
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};
```

### 3. RTK Query Cache Patching (Frontend)
```javascript
// In a component like AdminDashboard.jsx
import { useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { dashboardApi } from '../../store/api/dashboardApi';
import { socket } from '../../services/socket';

export const AdminDashboard = () => {
  const { data, isLoading } = dashboardApi.useGetAdminDashboardQuery();
  const dispatch = useDispatch();

  useEffect(() => {
    const handleNewCheckIn = (checkInData) => {
      // Patch the RTK Query cache manually to avoid a full network refetch
      dispatch(
        dashboardApi.util.updateQueryData('getAdminDashboard', undefined, (draft) => {
          draft.data.checkIns.unshift(checkInData);
        })
      );
    };

    socket.on('check_in_recorded', handleNewCheckIn);
    
    return () => {
      socket.off('check_in_recorded', handleNewCheckIn);
    };
  }, [dispatch]);

  if (isLoading) return <Spinner />;

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Priority Stack Layout */}
      <AlertsSection alerts={data.data.alerts} />
      <ZeroBalanceSection patients={data.data.zeroBalance} />
      <TodaysCheckIns checkIns={data.data.checkIns} />
      <BillingSummary billing={data.data.billingSummary} />
    </div>
  );
};
```
