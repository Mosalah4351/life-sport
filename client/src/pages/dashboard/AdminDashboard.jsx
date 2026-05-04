import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGetAdminDashboardQuery } from '../../store/api/dashboardApi';
import { 
  Users, 
  AlertCircle, 
  DollarSign, 
  Clock, 
  ArrowRight,
  TrendingUp,
  UserX,
  CheckCircle2,
  PackageCheck
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';

const AdminDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';
  
  const { data, isLoading, error } = useGetAdminDashboardQuery(undefined, {
    pollingInterval: 30000, // Refresh every 30s as fallback
  });

  if (isLoading) return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="h-8 w-56 animate-pulse bg-surface-200 rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1,2,3,4].map(i => <SkeletonCard key={i} />)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1,2,3].map(i => <div key={i} className="h-16 animate-pulse bg-surface-200 rounded-xl" />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="h-40 animate-pulse bg-surface-200 rounded-xl" />
          <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
            {[1,2,3,4,5].map(i => <SkeletonListItem key={i} />)}
          </div>
        </div>
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
            {[1,2,3].map(i => <SkeletonListItem key={i} />)}
          </div>
          <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
            {[1,2,3].map(i => <SkeletonListItem key={i} />)}
          </div>
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="font-semibold text-red-800">{t('dashboard.loadError', 'Failed to load dashboard data. Please refresh.')}</p>
      </div>
    </div>
  );

  const { checkIns, alerts, refillQueue, billingSummary, stats } = data.data;
  const { revenue, activePatients, todayCheckins } = stats;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">{t('dashboard.admin_title', 'Operational Command Center')}</h1>
          <p className="text-surface-500 mt-1">{t('dashboard.admin_subtitle', 'Live overview of clinic performance and patient status')}</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-surface-400 bg-surface-100 px-3 py-1.5 rounded-full">
          <Clock className="w-4 h-4" />
          <span>{new Date().toLocaleDateString(i18n.language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Primary KPIs: Revenue & Activity */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<DollarSign className="text-emerald-600" />} 
          title={t('dashboard.daily_revenue', "Today's Revenue")} 
          value={`${revenue.daily.toLocaleString()} EGP`} 
          color="emerald"
        />
        <StatCard 
          icon={<TrendingUp className="text-primary-600" />} 
          title={t('dashboard.weekly_revenue', 'Weekly Revenue')} 
          value={`${revenue.weekly.toLocaleString()} EGP`} 
          color="primary"
        />
        <StatCard 
          icon={<DollarSign className="text-primary-600" />} 
          title={t('dashboard.monthly_revenue', 'Monthly Revenue')} 
          value={`${revenue.monthly.toLocaleString()} EGP`} 
          color="primary"
        />
        <StatCard 
          icon={<Users className="text-amber-600" />} 
          title={t('dashboard.active_patients', 'Active Patients')} 
          value={activePatients} 
          color="amber"
        />
      </div>

      {/* Operational Alerts Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <button
          onClick={() => navigate('/checkins/queue')}
          className="bg-amber-50 border border-amber-100 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:border-amber-300 hover:shadow-sm transition-all text-start w-full"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-amber-100 rounded-lg"><AlertCircle className="w-5 h-5 text-amber-600" /></div>
            <div>
              <p className="text-xs font-bold text-amber-800 uppercase tracking-tight">{t('dashboard.active_alerts', 'Active Alerts')}</p>
              <p className="text-xl font-black text-amber-900">{alerts.length}</p>
            </div>
          </div>
          <ArrowRight size={20} className="text-amber-400 shrink-0" />
        </button>

        <button
          onClick={() => navigate('/patients')}
          className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:border-red-300 hover:shadow-sm transition-all text-start w-full"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg"><UserX className="w-5 h-5 text-red-600" /></div>
            <div>
              <p className="text-xs font-bold text-red-800 uppercase tracking-tight">{t('dashboard.refill_required', 'Refill Required')}</p>
              <p className="text-xl font-black text-red-900">{refillQueue.length}</p>
            </div>
          </div>
          <ArrowRight size={20} className="text-red-400 shrink-0" />
        </button>

        <button
          onClick={() => navigate('/checkins/history?filter=today')}
          className="bg-blue-50 border border-blue-100 p-4 rounded-xl flex items-center justify-between cursor-pointer hover:border-blue-300 hover:shadow-sm transition-all text-start w-full"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg"><Clock className="w-5 h-5 text-blue-600" /></div>
            <div>
              <p className="text-xs font-bold text-blue-800 uppercase tracking-tight">{t('dashboard.today_checkins', "Today's Check-ins")}</p>
              <p className="text-xl font-black text-blue-900">{todayCheckins}</p>
            </div>
          </div>
          <ArrowRight size={20} className="text-blue-400 shrink-0" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Feed: Live Activity */}
        <div className="lg:col-span-2 space-y-6">
          {/* Revenue Chart Section (Simplified) */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 p-5">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-bold text-surface-900 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-emerald-500" />
                {t('dashboard.revenue_by_company', 'Revenue by Company')}
              </h3>
            </div>
            <div className="space-y-4">
              {billingSummary.length > 0 ? (
                billingSummary.map((item, idx) => {
                  const percentage = revenue.monthly > 0 ? (item.totalRevenue / revenue.monthly) * 100 : 0;
                  const companyName = item.companyName === 'Self-Pay' ? t('patients.noBilling') : item.companyName;
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-surface-700">{companyName}</span>
                        <span className="text-surface-500">{item.totalSessions} {t('common.sessions')} • {item.totalRevenue.toLocaleString()} EGP</span>
                      </div>
                      <div className="h-2 w-full bg-surface-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full transition-all duration-1000" 
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              ) : (
                <p className="text-center text-surface-400 py-8 italic">{t('dashboard.no_billing_data', 'No billing data for current month')}</p>
              )}
            </div>
          </div>

          {/* Recent Check-ins */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
              <h3 className="font-bold text-surface-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-500" />
                {t('dashboard.recent_activity', 'Recent Activity')}
              </h3>
              <button onClick={() => navigate('/checkins/history')} className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1">
                {t('common.view_all', 'View All')}
                <ArrowRight className={`w-3 h-3 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div className="divide-y divide-surface-100">
              {checkIns.length > 0 ? (
                checkIns.map((checkin) => (
                  <ActivityItem 
                    key={checkin._id} 
                    checkin={checkin} 
                    isRTL={isRTL} 
                    i18n={i18n} 
                    t={t} 
                    navigate={navigate} 
                  />
                ))
              ) : (
                <div className="p-10 text-center text-surface-400 italic">
                  {t('dashboard.no_checkins_today', 'No check-ins recorded yet today')}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Alerts & Zero Balance */}
        <div className="space-y-6">
          {/* Critical Alerts */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-100 bg-amber-50">
              <h3 className="font-bold text-amber-900 flex items-center gap-2 text-sm uppercase tracking-wider">
                <AlertCircle className="w-4 h-4" />
                {t('dashboard.critical_alerts', 'Critical Alerts')}
              </h3>
            </div>
            <div className="divide-y divide-surface-100 max-h-[400px] overflow-y-auto">
              {alerts.length > 0 ? (
                alerts.map((alert) => (
                  <AlertItem 
                    key={alert._id} 
                    alert={alert} 
                    t={t} 
                    navigate={navigate}
                    i18n={i18n}
                  />
                ))
              ) : (
                <div className="p-10 text-center text-surface-400">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-green-400 opacity-70" />
                  <p className="italic text-sm">{t('dashboard.no_alerts', 'No active alerts')}</p>
                </div>
              )}
            </div>
          </div>

          {/* Refill Queue (Zero Balance) */}
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-100">
              <h3 className="font-bold text-red-900 flex items-center gap-2 text-sm uppercase tracking-wider">
                <UserX className="w-4 h-4 text-red-500" />
                {t('dashboard.refill_queue', 'Refill Queue')}
              </h3>
            </div>
            <div className="divide-y divide-surface-100">
              {refillQueue.length > 0 ? (
                refillQueue.map((p) => (
                  <div key={p._id} className="p-4 hover:bg-surface-50 transition-colors flex items-center justify-between">
                    <div>
                      <div className="font-semibold text-surface-900">{p.name}</div>
                      <div className="text-xs text-surface-500">{p.phone}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.sessionBalance <= 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                        {p.sessionBalance} {t('dashboard.sessions_left', 'sessions')}
                      </span>
                      <button 
                        onClick={() => navigate(`/patients/${p._id}`)}
                        className="p-1.5 hover:bg-surface-100 rounded-md text-surface-400 hover:text-primary-600 transition-colors"
                        title={t('common.profile')}
                      >
                        <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-10 text-center text-surface-400">
                  <PackageCheck className="w-10 h-10 mx-auto mb-3 text-emerald-400 opacity-70" />
                  <p className="italic text-sm">{t('dashboard.no_refills_needed', 'All active patients have sessions')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = React.memo(({ icon, title, value, trend, color }) => {
  const colorMap = {
    primary: 'bg-primary-50',
    amber: 'bg-amber-50',
    red: 'bg-red-50',
    emerald: 'bg-emerald-50',
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-surface-200 flex flex-col justify-between h-32">
      <div className="flex items-start justify-between">
        <div className={`p-2 rounded-lg ${colorMap[color] || 'bg-surface-50'}`}>
          {React.cloneElement(icon, { size: 20 })}
        </div>
        {trend && (
          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
            {trend}
          </span>
        )}
      </div>
      <div>
        <p className="text-xs font-bold text-surface-400 uppercase tracking-wider mb-0.5">{title}</p>
        <p className="text-xl font-black text-surface-900">{value}</p>
      </div>
    </div>
  );
});

const ActivityItem = React.memo(({ checkin, isRTL, i18n, t, navigate }) => (
  <div className="p-4 flex items-center justify-between hover:bg-surface-50 transition-colors">
    <div className="flex items-center gap-3 min-w-0">
      <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold shrink-0">
        {checkin.patientId?.name?.charAt(0) || '?'}
      </div>
      <div className="min-w-0">
        <p className="font-semibold text-surface-900 truncate flex items-center gap-2">
          {checkin.patientId?.name}
          <span className="text-xs font-bold text-emerald-600">+{checkin.revenue?.toLocaleString()} EGP</span>
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-0.5">
          <p className="text-xs text-surface-500">
            {new Date(checkin.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
          </p>
          {checkin.modalities?.length > 0 && (
            <div className="flex gap-1">
              {checkin.modalities.map((m, idx) => (
                <span key={idx} className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded border border-primary-100">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    <div className="text-right shrink-0">
      <p className="text-xs font-medium text-surface-500">{checkin.method === 'manual' ? t('checkins.method_manual') : t('checkins.method_qr')}</p>
      <button 
        onClick={() => navigate(`/patients/${checkin.patientId?._id}`)}
        className="text-xs text-primary-600 hover:underline font-bold uppercase tracking-tight"
      >
        {t('common.profile')}
      </button>
    </div>
  </div>
));

const AlertItem = React.memo(({ alert, t, navigate, i18n }) => (
  <div className="p-4 hover:bg-amber-50/30 transition-colors border-l-4 border-amber-400">
    <p className="font-bold text-sm text-surface-900">{alert.patientId.name}</p>
    <p className="text-xs text-amber-700 font-medium mt-1 uppercase tracking-tight">{t(`alerts.type.${alert.type}`)}</p>
    <p className="text-sm text-surface-600 mt-1 line-clamp-2">
      {i18n.language === 'ar' && alert.messageAr ? alert.messageAr : alert.message}
    </p>
    <div className="mt-2 flex justify-between items-center">
      <span className="text-[10px] text-surface-400 uppercase font-bold">
        {new Date(alert.createdAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
      </span>
      <button onClick={() => navigate(`/patients/${alert.patientId._id}`)} className="text-xs text-primary-600 font-bold hover:underline uppercase">
        {t('common.action', 'Fix Now')}
      </button>
    </div>
  </div>
));

export default AdminDashboard;
