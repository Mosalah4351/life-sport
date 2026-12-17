import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGetPhysioDashboardQuery } from '../../store/api/dashboardApi';
import { 
  Users, 
  AlertCircle, 
  Clock, 
  ArrowRight,
  ClipboardList,
  Stethoscope,
  CheckCircle2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { SkeletonCard, SkeletonListItem } from '../../components/atoms/Skeleton';

const PhysioDashboard = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const isRTL = i18n.language === 'ar';
  
  const { data, isLoading, error } = useGetPhysioDashboardQuery(undefined, {
    pollingInterval: 30000,
  });

  if (isLoading) return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      <div className="h-8 w-56 animate-pulse bg-surface-200 rounded-lg" />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {[1,2].map(i => <SkeletonCard key={i} />)}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-surface-200 overflow-hidden">
          {[1,2,3,4].map(i => <SkeletonListItem key={i} />)}
        </div>
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          {[1,2,3].map(i => <SkeletonListItem key={i} />)}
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

  const { checkIns, alerts, stats } = data.data;
  const { activePatients, todayCheckins } = stats;

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">
      {/* Welcome Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">{t('dashboard.physio_title', 'Clinical Management')}</h1>
          <p className="text-surface-500 mt-1">{t('dashboard.physio_subtitle', 'Patient queue and clinical monitoring')}</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-surface-400 bg-surface-100 px-3 py-1.5 rounded-full">
          <Clock className="w-4 h-4" />
          <span>{new Date().toLocaleDateString(i18n.language, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</span>
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard 
          icon={<Stethoscope className="text-primary-600" />} 
          title={t('dashboard.today_patients', "Patients Today")} 
          value={todayCheckins} 
          color="primary"
        />
        <StatCard 
          icon={<Users className="text-amber-600" />} 
          title={t('dashboard.active_patients', 'Active Patients')} 
          value={activePatients} 
          color="amber"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Feed: Live Patient Queue */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-surface-100">
              <h2 className="font-bold text-surface-900 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary-500" />
                {t('dashboard.patient_queue', 'Patient Queue')}
              </h2>
              <button onClick={() => navigate('/checkins/history')} className="text-xs font-medium text-primary-600 hover:text-primary-700 flex items-center gap-1">
                {t('common.view_all', 'View All')}
                <ArrowRight className={`w-3 h-3 ${isRTL ? 'rotate-180' : ''}`} />
              </button>
            </div>
            <div className="divide-y divide-surface-100">
              {checkIns.length > 0 ? (
                checkIns.map((checkin) => (
                  <QueueItem 
                    key={checkin._id} 
                    checkin={checkin} 
                    isRTL={isRTL} 
                    i18n={i18n} 
                    t={t} 
                    navigate={navigate} 
                  />
                ))
              ) : (
                <div className="p-10 text-center text-surface-500">
                  <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
                  <p className="italic text-sm">{t('dashboard.no_queue', 'No patients checked in yet today')}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar: Alerts */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-surface-200 overflow-hidden">
            <div className="flex items-center px-5 py-4 border-b border-surface-100 bg-amber-50">
              <h3 className="font-bold text-amber-900 flex items-center gap-2 text-sm uppercase tracking-wider">
                <AlertCircle className="w-4 h-4" />
                {t('dashboard.clinical_alerts', 'Clinical Alerts')}
              </h3>
            </div>
            <div className="divide-y divide-surface-100 max-h-[600px] overflow-y-auto">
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
                <div className="p-10 text-center text-surface-500">
                  <CheckCircle2 className="w-10 h-10 mx-auto mb-3 text-green-400 opacity-70" />
                  <p className="italic text-sm">{t('dashboard.no_alerts', 'No active alerts')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard = React.memo(({ icon, title, value, color }) => {
  const colorMap = {
    primary: 'bg-primary-50',
    amber: 'bg-amber-50',
  };

  return (
    <div className="bg-white p-5 rounded-xl shadow-sm border border-surface-200 flex flex-col justify-between h-32">
      <div className="flex items-start justify-between">
        <div className={`p-2 rounded-lg ${colorMap[color] || 'bg-surface-50'}`}>
          {React.cloneElement(icon, { size: 20 })}
        </div>
      </div>
      <div>
        <p className="text-xs font-bold text-surface-500 uppercase tracking-wider mb-0.5">{title}</p>
        <p className="text-xl font-black text-surface-900">{value}</p>
      </div>
    </div>
  );
});

const QueueItem = React.memo(({ checkin, isRTL, i18n, t, navigate }) => (
  <div className="p-4 flex items-center justify-between hover:bg-surface-50 transition-colors">
    <div className="flex items-center gap-4 min-w-0">
      <div className="w-12 h-12 rounded-full bg-surface-100 text-surface-700 flex items-center justify-center font-bold shrink-0 border border-surface-200">
        {checkin.patientId?.name?.charAt(0) || '?'}
      </div>
      <div className="min-w-0">
        <p className="font-bold text-surface-900 truncate text-lg">
          {checkin.patientId?.name}
        </p>
        <div className="flex flex-wrap items-center gap-2 mt-1">
          <span className="text-xs font-medium text-surface-500 bg-surface-50 px-2 py-0.5 rounded-md border border-surface-100">
            {new Date(checkin.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
          </span>
          {checkin.modalities?.length > 0 && (
            <div className="flex gap-1">
              {checkin.modalities.map((m, idx) => (
                <span key={idx} className="text-[10px] font-bold bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full border border-primary-100 uppercase tracking-tight">
                  {m}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
    <div className="flex items-center gap-6">
      <div className="text-right hidden sm:block">
        <p className="text-[10px] font-black text-surface-500 uppercase tracking-widest">{t('common.balance', 'Balance')}</p>
        <p className={`text-sm font-bold ${checkin.patientId?.sessionBalance <= 2 ? 'text-red-600' : 'text-surface-900'}`}>
          {checkin.patientId?.sessionBalance} {t('common.sessions', 'sessions')}
        </p>
      </div>
      <button 
        onClick={() => navigate(`/dashboard/patients/${checkin.patientId?._id}`)}
        className="p-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg shadow-sm transition-all hover:scale-105 active:scale-95"
        title={t('common.view_profile', 'View Profile')}
      >
        <ArrowRight className={`w-5 h-5 ${isRTL ? 'rotate-180' : ''}`} />
      </button>
    </div>
  </div>
));

const AlertItem = React.memo(({ alert, t, navigate, i18n }) => (
  <div className="p-4 hover:bg-amber-50/30 transition-colors border-l-4 border-amber-400">
    <div className="flex justify-between items-start">
      <p className="font-bold text-sm text-surface-900">{alert.patientId.name}</p>
      <span className="text-[10px] text-surface-500 font-bold">
        {new Date(alert.createdAt).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
      </span>
    </div>
    <p className="text-[10px] text-amber-700 font-black mt-1 uppercase tracking-widest">{t(`alerts.type.${alert.type}`)}</p>
    <p className="text-sm text-surface-600 mt-1 line-clamp-3 leading-relaxed">
      {i18n.language === 'ar' && alert.messageAr ? alert.messageAr : alert.message}
    </p>
    <button 
      onClick={() => navigate(`/dashboard/patients/${alert.patientId._id}`)} 
      className="mt-3 text-xs text-primary-600 font-black hover:text-primary-800 uppercase tracking-wider flex items-center gap-1 group"
    >
      {t('common.view_details', 'View Details')}
      <ArrowRight className={`w-3 h-3 transition-transform group-hover:translate-x-1 ${i18n.language === 'ar' ? 'rotate-180' : ''}`} />
    </button>
  </div>
));

export default PhysioDashboard;
