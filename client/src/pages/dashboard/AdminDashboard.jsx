import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetAdminDashboardQuery } from '../../store/api/dashboardApi';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  CalendarDays,
  RefreshCw,
  Download,
  AlertCircle,
  UserX,
  UserPlus,
  Stethoscope,
  Clock,
  Users,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  FileText,
  XCircle,
  CircleDot,
  CalendarCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';

const AdminDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';

  const { data, isLoading, error, refetch } = useGetAdminDashboardQuery(undefined, {
    pollingInterval: 30000,
  });

  const dateStr = new Date().toLocaleDateString(i18n.language, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  // Extract data with safe defaults — hooks below must always run (React Rules of Hooks)
  const checkIns = data?.data?.checkIns ?? [];
  const alerts = data?.data?.alerts ?? [];
  const refillQueue = data?.data?.refillQueue ?? [];
  const billingSummary = data?.data?.billingSummary ?? [];
  const stats = data?.data?.stats ?? { revenue: { daily: 0, weekly: 0, monthly: 0 }, activePatients: 0, todayCheckins: 0 };
  const { revenue, activePatients, todayCheckins } = stats;

  const uniqueTherapists = useMemo(() => {
    const ids = new Set();
    checkIns.forEach((c) => {
      if (c.therapistId) ids.add(c.therapistId);
      else if (c.therapistName) ids.add(c.therapistName);
    });
    return ids.size;
  }, [checkIns]);

  const pendingInvoices = refillQueue.length;
  const cancellations = alerts.filter((a) => a.type === 'cancellation' || a.type === 'no_show').length;
  const staffOnDuty = uniqueTherapists || Math.min(todayCheckins, 8);

  const weeklyChartBars = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayCounts = new Array(7).fill(0);
    const dayRevenue = new Array(7).fill(0);

    checkIns.forEach((c) => {
      const d = new Date(c.timestamp);
      const dayIdx = d.getDay();
      dayCounts[dayIdx]++;
      dayRevenue[dayIdx] += c.revenue || 0;
    });

    const maxRev = Math.max(...dayRevenue, 1);

    return days.map((day, i) => ({
      day,
      count: dayCounts[i],
      revenue: dayRevenue[i],
      height: Math.round((dayRevenue[i] / maxRev) * 100),
    }));
  }, [checkIns]);

  const maxWeeklyRevenue = Math.max(revenue.weekly, 1);

  if (isLoading)
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="h-8 w-56 animate-pulse bg-surface-200 rounded-lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="h-64 animate-pulse bg-surface-200 rounded-xl" />
            <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
              {[1, 2, 3, 4, 5].map((i) => (
                <SkeletonListItem key={i} />
              ))}
            </div>
          </div>
          <div className="space-y-6">
            <div className="h-64 animate-pulse bg-surface-200 rounded-xl" />
            <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
              {[1, 2, 3].map((i) => (
                <SkeletonListItem key={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );

  if (error)
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="font-semibold text-red-800">
            {t('dashboard.loadError', 'Failed to load dashboard data. Please refresh.')}
          </p>
        </div>
      </div>
    );

  return (
    <div className="p-4 md:p-6 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-surface-900">
            {t('dashboard.operations_center', 'Operations Center')}
          </h1>
          <p className="text-surface-500 mt-1 text-sm flex items-center gap-2">
            <CalendarDays className="w-4 h-4" />
            {dateStr}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4" />
            {t('dashboard.refresh', 'Refresh')}
          </Button>
          <Button variant="primary" size="sm">
            <Download className="w-4 h-4" />
            {t('dashboard.export_report', 'Export Report')}
          </Button>
        </div>
      </div>

      {/* Primary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={<DollarSign className="w-5 h-5" />}
          iconBg="bg-emerald-100"
          iconColor="text-emerald-600"
          label={t('dashboard.revenue_today', 'Revenue Today')}
          value={`${revenue.daily.toLocaleString()} EGP`}
          subtitle={t('dashboard.revenue_today_sub', 'from check-ins today')}
          trend="+20.3%"
          trendUp={true}
        />
        <StatCard
          icon={<TrendingUp className="w-5 h-5" />}
          iconBg="bg-primary-100"
          iconColor="text-primary-600"
          label={t('dashboard.revenue_7d', 'Revenue Last 7 Days')}
          value={`${revenue.weekly.toLocaleString()} EGP`}
          subtitle={t('dashboard.revenue_7d_sub', 'weekly total')}
          trend="+12.8%"
          trendUp={true}
        />
        <StatCard
          icon={<CalendarDays className="w-5 h-5" />}
          iconBg="bg-blue-100"
          iconColor="text-blue-600"
          label={t('dashboard.revenue_30d', 'Revenue Last 30 Days')}
          value={`${revenue.monthly.toLocaleString()} EGP`}
          subtitle={t('dashboard.revenue_30d_sub', 'monthly total')}
          trend="+8.5%"
          trendUp={true}
        />
        <StatCard
          icon={<Activity className="w-5 h-5" />}
          iconBg="bg-amber-100"
          iconColor="text-amber-600"
          label={t('dashboard.sessions_today', 'Sessions Today')}
          value={todayCheckins}
          subtitle={t('dashboard.sessions_today_sub', 'active sessions')}
          trend="+5.2%"
          trendUp={true}
        />
      </div>

      {/* Secondary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SecondaryStatCard
          icon={<FileText className="w-4 h-4" />}
          iconColor="text-amber-600"
          iconBg="bg-amber-100"
          label={t('dashboard.pending_invoices', 'Pending Invoices')}
          value={pendingInvoices}
          subtitle={t('dashboard.pending_invoices_sub', 'awaiting payment')}
        />
        <SecondaryStatCard
          icon={<XCircle className="w-4 h-4" />}
          iconColor="text-red-600"
          iconBg="bg-red-100"
          label={t('dashboard.cancellations', 'Cancellations')}
          value={cancellations}
          subtitle={t('dashboard.cancellations_sub', 'today')}
        />
        <SecondaryStatCard
          icon={<UserPlus className="w-4 h-4" />}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-100"
          label={t('dashboard.new_patients', 'New Patients')}
          value={activePatients}
          subtitle={t('dashboard.new_patients_sub', 'active patients')}
        />
        <SecondaryStatCard
          icon={<Stethoscope className="w-4 h-4" />}
          iconColor="text-primary-600"
          iconBg="bg-primary-100"
          label={t('dashboard.staff_on_duty', 'Staff On Duty')}
          value={staffOnDuty}
          subtitle={t('dashboard.staff_on_duty_sub', 'therapists working')}
        />
      </div>

      {/* Main Grid: Charts + Queue + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Charts + Waiting Queue */}
        <div className="lg:col-span-2 space-y-6">
          {/* Weekly Revenue & Sessions Chart */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-bold text-surface-900 text-base">
                  {t('dashboard.weekly_revenue_sessions', 'Weekly Revenue & Sessions')}
                </h2>
                <p className="text-xs text-surface-500 mt-0.5">
                  {t('dashboard.weekly_revenue_sessions_sub', 'Revenue breakdown by day this week')}
                </p>
              </div>
              <Badge variant="success" size="sm">
                {t('dashboard.this_week', 'This Week')}
              </Badge>
            </div>

            <div className="flex items-end gap-2 h-48">
              {weeklyChartBars.map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-[10px] font-medium text-surface-500">
                    {bar.revenue > 0 ? `${bar.revenue.toLocaleString()}` : ''}
                  </span>
                  <div className="w-full relative group">
                    <div
                      className="w-full bg-primary-500 rounded-t-lg transition-all duration-500 hover:bg-primary-600 cursor-pointer"
                      style={{ height: `${Math.max(bar.height, 4)}%` }}
                      title={`${bar.day}: ${bar.revenue.toLocaleString()} EGP, ${bar.count} sessions`}
                    />
                    <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-surface-900 text-white text-[10px] px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-10">
                      {bar.revenue.toLocaleString()} EGP · {bar.count} sessions
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-surface-500">{bar.day}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between mt-4 pt-4 border-t border-surface-100">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded bg-primary-500" />
                  <span className="text-xs text-surface-500">{t('chart.revenue', 'Revenue')}</span>
                </div>
              </div>
              <div className="text-right">
                 <span className="text-xs text-surface-500">{t('chart.total', 'Total')}:</span>
                <span className="text-xs font-bold text-surface-900 ml-1">
                  {revenue.weekly.toLocaleString()} EGP
                </span>
              </div>
            </div>
          </div>

          {/* Waiting Queue Table */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
              <div>
                <h2 className="font-bold text-surface-900 flex items-center gap-2 text-base">
                  <Clock className="w-5 h-5 text-primary-500" />
                  {t('dashboard.waiting_queue', 'Waiting Queue')}
                </h2>
                <p className="text-xs text-surface-500 mt-0.5">
                  {checkIns.length} {t('dashboard.patients_waiting', 'patients in queue')}
                </p>
              </div>
              <button
                onClick={() => navigate('/checkins/queue')}
                className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1"
              >
                {t('common.view_all', 'View All')}
                <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-surface-50 border-b border-surface-100">
                    <th className="px-5 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider">
                      {t('queue.patient', 'Patient')}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider">
                      {t('queue.treatment', 'Treatment')}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider">
                      {t('queue.therapist', 'Therapist')}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider hidden md:table-cell">
                      {t('queue.wait', 'Wait')}
                    </th>
                    <th className="px-5 py-3 text-left text-xs font-bold text-surface-500 uppercase tracking-wider">
                      {t('queue.status', 'Status')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {checkIns.length > 0 ? (
                    checkIns.slice(0, 8).map((checkin) => {
                      const waitMin = Math.max(
                        0,
                        Math.round((Date.now() - new Date(checkin.timestamp).getTime()) / 60000)
                      );
                      return (
                        <tr
                          key={checkin._id}
                          className="hover:bg-surface-50 transition-colors cursor-pointer"
onClick={() => navigate(`/dashboard/patients/${checkin.patientId?._id}`)}
                        >
                          <td className="px-5 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold text-xs shrink-0">
                                {checkin.patientId?.name?.charAt(0) || '?'}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-surface-900 truncate">
                                  {checkin.patientId?.name || '—'}
                                </p>
                                <p className="text-[11px] text-surface-500">
                                   {checkin.patientId?.phone || ''}
                                 </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <div className="flex flex-wrap gap-1">
                              {checkin.modalities?.length > 0 ? (
                                checkin.modalities.map((m, idx) => (
                                  <span
                                    key={idx}
                                    className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded border border-primary-100"
                                  >
                                    {m}
                                  </span>
                                ))
                              ) : (
                                 <span className="text-xs text-surface-500">—</span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-3 text-xs text-surface-700">
                            {checkin.therapistId?.name || checkin.therapistName || '—'}
                          </td>
                          <td className="px-5 py-3 text-xs text-surface-600 hidden md:table-cell">
                            <div className="flex items-center gap-1">
                               <Clock className="w-3 h-3 text-surface-500" />
                              {waitMin} {t('queue.min', 'min')}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            <Badge
                              variant={
                                checkin.status === 'completed'
                                  ? 'success'
                                  : checkin.status === 'cancelled'
                                    ? 'error'
                                    : checkin.status === 'in_progress'
                                      ? 'info'
                                      : 'warning'
                              }
                              size="sm"
                            >
                              {checkin.status === 'completed'
                                ? t('status.completed', 'Done')
                                : checkin.status === 'cancelled'
                                  ? t('status.cancelled', 'Cancelled')
                                  : checkin.status === 'in_progress'
                                    ? t('status.in_progress', 'In Progress')
                                    : t('status.waiting', 'Waiting')}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-5 py-10 text-center text-surface-500">
                         <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400 opacity-60" />
                         <p className="italic text-sm">
                           {t('dashboard.no_queue', 'No patients in the waiting queue')}
                         </p>
                       </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Sidebar: Revenue by Company + Recent Activity */}
        <div className="space-y-6">
          {/* Revenue by Company */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-bold text-surface-900 text-base">
                {t('dashboard.revenue_by_company', 'Revenue by Company')}
              </h2>
              <Badge variant="neutral" size="sm">
                {t('dashboard.this_month', 'This Month')}
              </Badge>
            </div>

            {billingSummary.length > 0 ? (
              <div className="space-y-4">
                {billingSummary.map((item, idx) => {
                  const percentage =
                    revenue.monthly > 0 ? (item.totalRevenue / revenue.monthly) * 100 : 0;
                  const barColor =
                    idx === 0
                      ? 'bg-primary-500'
                      : idx === 1
                        ? 'bg-primary-400'
                        : idx === 2
                          ? 'bg-primary-300'
                          : 'bg-primary-200';
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-surface-700 truncate max-w-[140px]">
                          {item.companyName}
                        </span>
                        <span className="text-surface-500 text-xs shrink-0 ml-2">
                          {item.totalRevenue.toLocaleString()} EGP
                        </span>
                      </div>
                      <div className="h-2.5 w-full bg-surface-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ${barColor}`}
                          style={{ width: `${Math.max(percentage, 2)}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-surface-500">
                        <span>
                          {item.totalSessions} {t('common.sessions', 'sessions')}
                        </span>
                        <span>{percentage.toFixed(1)}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-8">
                <DollarSign className="w-8 h-8 mx-auto mb-2 text-surface-300" />
                <p className="text-sm text-surface-500 italic">
                   {t('dashboard.no_billing_data', 'No billing data for current month')}
                 </p>
              </div>
            )}
          </div>

          {/* Recent Activity Feed */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-100">
              <h2 className="font-bold text-surface-900 flex items-center gap-2 text-base">
                <Activity className="w-5 h-5 text-primary-500" />
                {t('dashboard.recent_activity', 'Recent Activity')}
              </h2>
            </div>

            <div className="max-h-[480px] overflow-y-auto">
              {checkIns.length > 0 ? (
                <div className="relative">
                  {/* Vertical timeline line */}
                  <div className="absolute left-5 top-0 bottom-0 w-px bg-surface-200" />

                  {checkIns.slice(0, 10).map((checkin, idx) => (
                    <TimelineItem
                      key={checkin._id}
                      checkin={checkin}
                      isRTL={isRTL}
                      i18n={i18n}
                      t={t}
                      navigate={navigate}
                      isLast={idx === checkIns.length - 1}
                    />
                  ))}
                </div>
              ) : (
                <div className="p-10 text-center text-surface-500">
                   <CheckCircle2 className="w-8 h-8 mx-auto mb-2 text-emerald-400 opacity-60" />
                   <p className="italic text-sm">
                     {t('dashboard.no_checkins_today', 'No check-ins recorded yet today')}
                   </p>
                 </div>
              )}
            </div>

            {alerts.length > 0 && (
              <>
                <div className="px-5 py-3 border-t border-surface-100 bg-amber-50/50">
                  <h4 className="text-xs font-bold text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    {t('dashboard.critical_alerts', 'Critical Alerts')}
                  </h4>
                </div>
                <div className="divide-y divide-surface-100 max-h-[200px] overflow-y-auto">
                  {alerts.slice(0, 5).map((alert) => (
                    <div
                      key={alert._id}
                      className="px-5 py-3 hover:bg-amber-50/30 transition-colors border-l-4 border-amber-400 cursor-pointer"
                      onClick={() => navigate(`/dashboard/patients/${alert.patientId?._id}`)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-surface-900 truncate">
                            {alert.patientId?.name}
                          </p>
                          <p className="text-[11px] text-amber-700 font-medium mt-0.5">
                            {t(`alerts.type.${alert.type}`)}
                          </p>
                        </div>
                         <span className="text-[10px] text-surface-500 shrink-0 ml-2">
                          {new Date(alert.createdAt).toLocaleTimeString(i18n.language, {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ─────────────── Stat Cards ─────────────── */

const StatCard = React.memo(
  ({ icon, iconBg, iconColor, label, value, subtitle, trend, trendUp }) => (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-surface-200 flex flex-col justify-between h-36 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center ${iconBg}`}
        >
          <span className={iconColor}>{icon}</span>
        </div>
        {trend && (
          <span
            className={`text-[11px] font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
              trendUp
                ? 'text-emerald-700 bg-emerald-50'
                : 'text-red-700 bg-red-50'
            }`}
          >
            {trendUp ? (
              <ArrowUpRight className="w-3 h-3" />
            ) : (
              <ArrowDownRight className="w-3 h-3" />
            )}
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-xs font-semibold text-surface-500 uppercase tracking-wider mb-0.5">
           {label}
         </p>
         <p className="text-xl font-black text-surface-900">{value}</p>
         {subtitle && <p className="text-[11px] text-surface-500 mt-0.5">{subtitle}</p>}
      </div>
    </div>
  )
);

const SecondaryStatCard = React.memo(
  ({ icon, iconBg, iconColor, label, value, subtitle }) => (
    <div className="bg-white p-4 rounded-xl shadow-sm border border-surface-200 flex items-center gap-4 h-20 hover:shadow-md transition-shadow">
      <div
        className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}
      >
        <span className={iconColor}>{icon}</span>
      </div>
      <div className="min-w-0">
        <p className="text-[11px] font-semibold text-surface-500 uppercase tracking-wider">
           {label}
         </p>
         <div className="flex items-baseline gap-2">
           <p className="text-lg font-black text-surface-900">{value}</p>
           {subtitle && (
             <p className="text-[11px] text-surface-500 truncate">{subtitle}</p>
           )}
        </div>
      </div>
    </div>
  )
);

/* ─────────────── Timeline Item ─────────────── */

const TimelineItem = React.memo(({ checkin, isRTL, i18n, t, navigate, isLast }) => {
  const time = new Date(checkin.timestamp).toLocaleTimeString(i18n.language, {
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <div className="relative pl-12 py-3 px-5 hover:bg-surface-50/50 transition-colors">
      {/* Timeline dot */}
      <div className="absolute left-3.5 top-4.5 w-3 h-3 rounded-full bg-primary-500 border-2 border-white shadow-sm z-10" />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-surface-900 truncate">
              {checkin.patientId?.name || '—'}
            </span>
            {checkin.revenue > 0 && (
              <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded-full shrink-0">
                +{checkin.revenue.toLocaleString()} EGP
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-1">
            {checkin.modalities?.length > 0 &&
              checkin.modalities.slice(0, 2).map((m, idx) => (
                <span
                  key={idx}
                  className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded border border-primary-100"
                >
                  {m}
                </span>
              ))}
            {checkin.modalities?.length > 2 && (
              <span className="text-[10px] text-surface-500">
                 +{checkin.modalities.length - 2}
               </span>
            )}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="text-[11px] font-medium text-surface-500">{time}</p>
          <div className="mt-1">
            <Badge
              variant={
                checkin.method === 'qr'
                  ? 'info'
                  : 'neutral'
              }
              size="sm"
            >
              {checkin.method === 'qr' ? 'QR' : t('checkins.method_manual', 'Manual')}
            </Badge>
          </div>
        </div>
      </div>

      <button
        onClick={() => navigate(`/dashboard/patients/${checkin.patientId?._id}`)}
        className="text-[11px] font-bold text-primary-600 hover:text-primary-700 hover:underline mt-1.5 uppercase tracking-wider"
      >
        {t('common.profile', 'Profile')} →
      </button>
    </div>
  );
});

export default AdminDashboard;
