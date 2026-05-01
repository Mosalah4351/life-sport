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
  UserX
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const AdminDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';
  
  const { data, isLoading, error } = useGetAdminDashboardQuery(undefined, {
    pollingInterval: 30000, // Refresh every 30s as fallback
  });

  if (isLoading) return (
    <div className="p-6 flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (error) return (
    <div className="p-6 text-red-500 bg-red-50 rounded-lg">
      Error loading dashboard: {error.message || 'Unknown error'}
    </div>
  );

  const { checkIns, alerts, zeroBalance, billingSummary } = data.data;

  // Calculate total estimated monthly revenue
  const totalRevenue = billingSummary.reduce((acc, curr) => acc + curr.totalRevenue, 0);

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

      {/* KPI Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={<Users className="text-primary-600" />} 
          title={t('dashboard.today_checkins', "Today's Check-ins")} 
          value={checkIns.length} 
          trend="+5%"
          color="primary"
        />
        <StatCard 
          icon={<AlertCircle className="text-amber-600" />} 
          title={t('dashboard.active_alerts', 'Active Alerts')} 
          value={alerts.length} 
          color="amber"
        />
        <StatCard 
          icon={<UserX className="text-red-600" />} 
          title={t('dashboard.zero_balance', 'Refill Required')} 
          value={zeroBalance.length} 
          color="red"
        />
        <StatCard 
          icon={<TrendingUp className="text-emerald-600" />} 
          title={t('dashboard.est_revenue', 'Monthly Revenue')} 
          value={`${totalRevenue.toLocaleString()} EGP`} 
          color="emerald"
        />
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
                  const percentage = totalRevenue > 0 ? (item.totalRevenue / totalRevenue) * 100 : 0;
                  return (
                    <div key={idx} className="space-y-1.5">
                      <div className="flex justify-between text-sm">
                        <span className="font-medium text-surface-700">{item.companyName}</span>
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
              <button onClick={() => navigate('/checkins')} className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1">
                {t('common.view_all', 'View All')}
                <ArrowRight className={`w-3 h-3 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div className="divide-y divide-surface-100">
              {checkIns.length > 0 ? (
                checkIns.map((checkin) => (
                  <div key={checkin._id} className="p-4 flex items-center justify-between hover:bg-surface-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold">
                        {checkin.patientId.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-surface-900">{checkin.patientId.name}</p>
                        <p className="text-xs text-surface-500">
                          {new Date(checkin.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium text-surface-700">{checkin.type === 'manual' ? t('checkins.manual') : t('checkins.qr')}</p>
                      <button 
                        onClick={() => navigate(`/patients/${checkin.patientId._id}`)}
                        className="text-xs text-primary-600 hover:underline"
                      >
                        {t('common.profile')}
                      </button>
                    </div>
                  </div>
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
                  <div key={alert._id} className="p-4 hover:bg-amber-50/30 transition-colors border-l-4 border-amber-400">
                    <p className="font-bold text-sm text-surface-900">{alert.patientId.name}</p>
                    <p className="text-xs text-amber-700 font-medium mt-1 uppercase tracking-tight">{t(`alerts.type.${alert.type}`)}</p>
                    <p className="text-sm text-surface-600 mt-1 line-clamp-2">{alert.message}</p>
                    <div className="mt-2 flex justify-between items-center">
                      <span className="text-[10px] text-surface-400 uppercase font-bold">
                        {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <button onClick={() => navigate(`/patients/${alert.patientId._id}`)} className="text-xs text-primary-600 font-bold hover:underline uppercase">
                        {t('common.action', 'Fix Now')}
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-10 text-center text-surface-400 italic text-sm">
                  {t('dashboard.no_alerts', 'No active alerts')}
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
              {zeroBalance.length > 0 ? (
                zeroBalance.map((patient) => (
                  <div key={patient._id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-sm text-surface-900">{patient.name}</p>
                      <p className="text-xs text-red-600 font-bold uppercase">{t('dashboard.zero_sessions', '0 Sessions Left')}</p>
                    </div>
                    <button 
                      onClick={() => navigate(`/patients/${patient._id}`)}
                      className="p-2 bg-primary-50 text-primary-600 rounded-lg hover:bg-primary-100 transition-colors"
                    >
                      <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-surface-400 italic text-sm">
                  {t('dashboard.all_good', 'All active patients have sessions')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = ({ icon, title, value, trend, color }) => {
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
};

export default AdminDashboard;
