import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGetAdminDashboardQuery } from '../../store/api/dashboardApi';
import { Users, AlertCircle, Clock, ArrowRight, UserPlus, QrCode, UserX, CheckCircle2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';

const ReceptionistDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';

  const { data, isLoading, error } = useGetAdminDashboardQuery(undefined, {
    pollingInterval: 30000,
  });

  if (isLoading) return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div className="h-8 w-48 animate-pulse bg-surface-200 rounded-lg" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[1,2,3,4].map(i => <div key={i} className="h-20 animate-pulse bg-surface-200 rounded-xl" />)}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1,2,3].map(i => <SkeletonCard key={i} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          {[1,2,3,4].map(i => <SkeletonListItem key={i} />)}
        </div>
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          {[1,2,3,4].map(i => <SkeletonListItem key={i} />)}
        </div>
      </div>
    </div>
  );

  if (error) return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
        <p className="font-semibold text-red-800">{t('dashboard.loadError', 'Failed to load dashboard data. Please refresh.')}</p>
      </div>
    </div>
  );

  const { checkIns = [], alerts = [], refillQueue = [], stats = {} } = data.data;
  const { activePatients = 0, todayCheckins = 0 } = stats;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">
            {t('dashboard.receptionist_title', 'Reception Desk')}
          </h1>
          <p className="text-surface-500 mt-1">
            {t('dashboard.receptionist_subtitle', 'Today\'s activity and quick actions')}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-surface-400 bg-surface-100 px-3 py-1.5 rounded-full">
          <Clock className="w-4 h-4" />
          <span>{new Date().toLocaleDateString(i18n.language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <QuickAction
          icon={<QrCode className="w-5 h-5" />}
          label={t('nav.checkins', 'Check In')}
          color="primary"
          onClick={() => navigate('/checkins')}
        />
        <QuickAction
          icon={<UserPlus className="w-5 h-5" />}
          label={t('patients.register', 'Register Patient')}
          color="emerald"
          onClick={() => navigate('/patients/new')}
        />
        <QuickAction
          icon={<Users className="w-5 h-5" />}
          label={t('nav.patients', 'Patients')}
          color="blue"
          onClick={() => navigate('/patients')}
        />
        <QuickAction
          icon={<Clock className="w-5 h-5" />}
          label={t('checkins.history', 'History')}
          color="amber"
          onClick={() => navigate('/checkins/history')}
        />
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          icon={<Clock className="text-blue-600" />}
          title={t('dashboard.today_checkins', "Today's Check-ins")}
          value={todayCheckins}
          color="blue"
          onClick={() => navigate('/checkins/history')}
        />
        <StatCard
          icon={<Users className="text-emerald-600" />}
          title={t('dashboard.active_patients', 'Active Patients')}
          value={activePatients}
          color="emerald"
          onClick={() => navigate('/patients')}
        />
        <StatCard
          icon={<AlertCircle className="text-amber-600" />}
          title={t('dashboard.active_alerts', 'Active Alerts')}
          value={alerts.length}
          color="amber"
          onClick={() => navigate('/checkins/queue')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Check-ins */}
        <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between">
            <h3 className="font-bold text-surface-900 flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary-500" />
              {t('dashboard.recent_activity', 'Recent Check-ins')}
            </h3>
            <button
              onClick={() => navigate('/checkins/history')}
              className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1"
            >
              {t('common.view_all', 'View All')}
              <ArrowRight className={`w-3 h-3 ${isRTL ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <div className="divide-y divide-surface-100">
            {checkIns.length > 0 ? (
              checkIns.slice(0, 8).map((checkin) => (
                <div key={checkin._id} className="p-4 flex items-center justify-between hover:bg-surface-50 transition-colors">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold shrink-0 text-sm">
                      {checkin.patientId?.name?.charAt(0) || '?'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-surface-900 truncate text-sm">{checkin.patientId?.name}</p>
                      <p className="text-xs text-surface-400">
                        {new Date(checkin.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                        {' · '}
                        {checkin.method === 'manual' ? t('checkins.method_manual') : t('checkins.method_qr')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => navigate(`/dashboard/patients/${checkin.patientId?._id}`)}
                    className="text-xs text-primary-600 hover:underline font-semibold shrink-0"
                  >
                    {t('common.view')}
                  </button>
                </div>
              ))
            ) : (
              <div className="p-10 text-center text-surface-400 italic text-sm">
                {t('dashboard.no_checkins_today', 'No check-ins recorded yet today')}
              </div>
            )}
          </div>
        </div>

        {/* Refill Queue */}
        <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-surface-100">
            <h3 className="font-bold text-red-900 flex items-center gap-2 text-sm uppercase tracking-wider">
              <UserX className="w-4 h-4 text-red-500" />
              {t('dashboard.refill_queue', 'Refill Queue')}
            </h3>
          </div>
          <div className="divide-y divide-surface-100 max-h-72 overflow-y-auto">
            {refillQueue.length > 0 ? (
              refillQueue.map((p) => (
                <div key={p._id} className="p-4 hover:bg-surface-50 transition-colors flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-surface-900 text-sm">{p.name}</div>
                    <div className="text-xs text-surface-500">{p.phone}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${p.sessionBalance <= 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>
                      {p.sessionBalance} {t('dashboard.sessions_left', 'sessions')}
                    </span>
                    <button
                      onClick={() => navigate(`/dashboard/patients/${p._id}`)}
                      className="p-1.5 hover:bg-surface-100 rounded-md text-surface-400 hover:text-primary-600 transition-colors"
                    >
                      <ArrowRight className={`w-4 h-4 ${isRTL ? 'rotate-180' : ''}`} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-10 text-center text-surface-400 text-sm italic">
                {t('dashboard.no_refills_needed', 'All active patients have sessions')}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const QuickAction = ({ icon, label, color, onClick }) => {
  const colorMap = {
    primary: 'bg-primary-600 hover:bg-primary-700 text-white',
    emerald: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    blue: 'bg-blue-600 hover:bg-blue-700 text-white',
    amber: 'bg-amber-500 hover:bg-amber-600 text-white',
  };
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center gap-2 p-4 rounded-xl font-semibold text-sm transition-colors shadow-sm ${colorMap[color]}`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
};

const StatCard = ({ icon, title, value, color, onClick }) => {
  const colorMap = {
    blue: 'bg-blue-50',
    emerald: 'bg-emerald-50',
    amber: 'bg-amber-50',
  };
  return (
    <button
      onClick={onClick}
      className="bg-white p-5 rounded-xl shadow-sm border border-surface-200 flex items-center gap-4 w-full text-start hover:border-primary-200 transition-colors"
    >
      <div className={`p-3 rounded-xl ${colorMap[color] || 'bg-surface-50'}`}>
        {React.cloneElement(icon, { size: 22 })}
      </div>
      <div>
        <p className="text-xs font-bold text-surface-400 uppercase tracking-wider">{title}</p>
        <p className="text-2xl font-black text-surface-900 mt-0.5">{value}</p>
      </div>
    </button>
  );
};

export default ReceptionistDashboard;
