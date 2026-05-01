import React from 'react';
import { useTranslation } from 'react-i18next';
import { useGetPortalDataQuery } from '../../store/api/dashboardApi';
import { 
  Calendar, 
  FileText, 
  CreditCard, 
  ChevronRight,
  Activity,
  History,
  AlertTriangle,
  Stethoscope
} from 'lucide-react';

const PatientPortal = () => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  
  const { data, isLoading, error } = useGetPortalDataQuery();

  if (isLoading) return (
    <div className="min-h-screen bg-surface-50 flex justify-center items-center">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (error) return (
    <div className="p-6 text-red-500 bg-red-50 m-4 rounded-lg">
      {t('portal.error', 'Error loading portal data')}
    </div>
  );

  const { profile, activeClinicalNotes, unreadDoctorVisits, attendanceHistory } = data.data;

  return (
    <div className="min-h-screen bg-surface-50 pb-12">
      {/* Profile Header */}
      <div className="bg-primary-700 text-white px-6 pt-10 pb-16 rounded-b-[2.5rem] shadow-lg">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl font-bold border border-white/30">
            {profile.name.charAt(0)}
          </div>
          <div>
            <h1 className="text-xl font-bold">{profile.name}</h1>
            <p className="text-primary-200 text-sm">{profile.phone}</p>
          </div>
        </div>
        
        {/* Quick Balance Card */}
        <div className="mt-8 bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-4 flex justify-between items-center">
          <div>
            <p className="text-xs uppercase font-bold text-primary-200 tracking-wider mb-1">{t('portal.remaining_sessions', 'Remaining Sessions')}</p>
            <p className="text-3xl font-black">{profile.sessionBalance}</p>
          </div>
          <div className={`p-3 rounded-xl bg-white/20`}>
            <CreditCard className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="px-6 -mt-8 space-y-6">
        
        {/* Unread Doctor Visit Alerts */}
        {unreadDoctorVisits.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-sm flex gap-3 items-start animate-pulse">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-600">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-amber-900 text-sm">{t('portal.new_doctor_note', 'New Message from Doctor')}</p>
              <p className="text-amber-700 text-xs mt-0.5">{t('portal.check_history_below', 'Please check your visit history below')}</p>
            </div>
          </div>
        )}

        {/* Clinical Alerts / Precautions */}
        {activeClinicalNotes.length > 0 && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.clinical_notes', 'Health Reminders')}</h2>
            {activeClinicalNotes.map((note, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-4 shadow-sm border border-surface-100 flex gap-4">
                <div className="p-3 bg-red-50 rounded-xl text-red-500 h-fit">
                  <Activity className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-surface-900 text-sm uppercase tracking-tight">{t(`clinical.type.${note.type}`)}</p>
                  <p className="text-surface-600 text-sm mt-1 leading-relaxed">{note.note}</p>
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Treatment Program Summary */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.treatment_program', 'Treatment Program')}</h2>
          <div className="bg-white rounded-2xl p-5 shadow-sm border border-surface-100 space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <FileText className="w-4 h-4" />
                </div>
                <span className="font-bold text-surface-800 text-sm">{t('portal.current_plan', 'Active Program')}</span>
              </div>
              <span className="text-xs font-bold bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full uppercase">
                {profile.companyId?.name || 'Private'}
              </span>
            </div>
            <p className="text-surface-600 text-sm leading-relaxed bg-surface-50 p-3 rounded-xl border border-surface-100 italic">
              {profile.treatmentProgram || t('portal.no_program_desc', 'Your personalized program is being updated by your physiotherapist.')}
            </p>
          </div>
        </section>

        {/* Attendance History (Mobile Feed) */}
        <section className="space-y-3">
          <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.recent_visits', 'Visit History')}</h2>
          <div className="bg-white rounded-2xl shadow-sm border border-surface-100 overflow-hidden">
            {attendanceHistory.length > 0 ? (
              <div className="divide-y divide-surface-50">
                {attendanceHistory.map((visit, idx) => (
                  <div key={idx} className="p-4 flex items-center justify-between hover:bg-surface-50 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-xl bg-surface-100 flex flex-col items-center justify-center text-surface-500">
                        <span className="text-[10px] font-black uppercase">{new Date(visit.timestamp).toLocaleString(i18n.language, { month: 'short' })}</span>
                        <span className="text-lg font-black -mt-1">{new Date(visit.timestamp).getDate()}</span>
                      </div>
                      <div>
                        <p className="font-bold text-surface-900 text-sm">
                          {new Date(visit.timestamp).toLocaleDateString(i18n.language, { weekday: 'short' })} • {new Date(visit.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <p className="text-xs text-surface-400 font-medium">{visit.type === 'qr' ? t('checkins.qr') : t('checkins.manual')}</p>
                      </div>
                    </div>
                    {visit.doctorNotes && (
                      <div className="p-2 bg-emerald-50 text-emerald-600 rounded-full">
                        <Stethoscope className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-surface-400 italic text-sm">
                {t('portal.no_visits', 'No visits recorded yet')}
              </div>
            )}
            <button className="w-full py-4 text-xs font-bold text-surface-400 hover:text-primary-600 border-t border-surface-50 transition-colors uppercase tracking-widest">
              {t('common.view_full_history', 'View Full History')}
            </button>
          </div>
        </section>
      </div>

      {/* Quick Navigation / Footer Placeholder for Mobile */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/80 backdrop-blur-lg border-t border-surface-200 md:hidden">
        <div className="flex justify-around items-center">
          <NavIcon icon={<History />} active />
          <NavIcon icon={<Calendar />} />
          <NavIcon icon={<Activity />} />
          <NavIcon icon={<FileText />} />
        </div>
      </div>
    </div>
  );
};

const NavIcon = ({ icon, active }) => (
  <button className={`p-3 rounded-2xl transition-all ${active ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'text-surface-400 hover:bg-surface-100'}`}>
    {React.cloneElement(icon, { size: 20 })}
  </button>
);

export default PatientPortal;
