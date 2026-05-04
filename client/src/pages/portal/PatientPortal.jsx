import React, { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetPortalDataQuery } from '../../store/api/dashboardApi';
import {
  Calendar,
  FileText,
  CreditCard,
  History,
  AlertTriangle,
  Stethoscope,
  Activity,
  QrCode,
  KeyRound,
  TrendingDown
} from 'lucide-react';
import ChangePasswordModal from '../../components/atoms/ChangePasswordModal';

const SCHEDULE_ORDER = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const PatientPortal = () => {
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState('history'); // 'history' | 'schedule' | 'qr' | 'notes'
  const [showChangePw, setShowChangePw] = useState(false);

  const { data, isLoading, error } = useGetPortalDataQuery();

  // ALL hooks must be called before any early returns (Rules of Hooks)
  const sessionsThisMonth = useMemo(() => {
    const history = data?.data?.attendanceHistory || [];
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 30);
    return history.filter(v =>
      v.method !== 'excused' && new Date(v.timestamp) >= cutoff
    ).length;
  }, [data?.data?.attendanceHistory]);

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

  const {
    profile,
    unreadDoctorVisits,
    doctorVisitNotes = [],
    attendanceHistory,
    treatmentProgram = []
  } = data.data;

  const sortedSchedule = (profile.weeklySchedule || []).slice().sort(
    (a, b) => SCHEDULE_ORDER.indexOf(a) - SCHEDULE_ORDER.indexOf(b)
  );

  return (
    <div className="min-h-screen bg-surface-50 pb-24">
      {/* Profile Header */}
      <div className="bg-primary-700 text-white px-6 pt-10 pb-16 rounded-b-[2.5rem] shadow-lg">
        <div className="max-w-5xl mx-auto">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-2xl font-bold border border-white/30">
              {profile.name.charAt(0)}
            </div>
            <div>
              <h1 className="text-xl font-bold">{profile.name}</h1>
              <p className="text-primary-200 text-sm">{profile.phone}</p>
            </div>
            <button
              onClick={() => setShowChangePw(true)}
              className="ms-auto p-2 rounded-xl bg-white/10 hover:bg-white/20 transition-colors"
              title={t('auth.change_pw.title', 'Change Password')}
            >
              <KeyRound className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Balance Card */}
          <div className="mt-8 bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-4 flex justify-between items-center">
            <div>
              <p className="text-xs uppercase font-bold text-primary-200 tracking-wider mb-1">{t('portal.remaining_sessions', 'Remaining Sessions')}</p>
              <p className="text-3xl font-black">{profile.sessionBalance}</p>
            </div>
            <div className="text-end">
              {sessionsThisMonth > 0 && (
                <div className="flex items-center gap-1 text-primary-200 text-xs mb-2">
                  <TrendingDown className="w-3 h-3" />
                  <span>{sessionsThisMonth} {t('portal.used_this_month', 'used (30d)')}</span>
                </div>
              )}
              <div className="p-3 rounded-xl bg-white/20 inline-flex">
                <CreditCard className="w-6 h-6" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Area — 2-col on desktop */}
      <div className="max-w-5xl mx-auto px-6 md:-mt-8">
      <div className="md:grid md:grid-cols-[260px_1fr] md:gap-6 md:items-start">

      {/* Sidebar — visible on desktop only */}
      <div className="hidden md:flex flex-col gap-4 mt-0">
        {/* Mini QR card */}
        {profile.qrCode && (
          <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-4 flex flex-col items-center gap-3">
            <img src={profile.qrCode} alt="QR" className="w-32 h-32 rounded-xl border border-surface-100" />
            <p className="text-xs text-surface-400 text-center">{t('portal.qr_hint', 'Show at reception to check in')}</p>
          </div>
        )}
        {/* Schedule card */}
        {sortedSchedule.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-4">
            <p className="text-xs font-bold text-surface-500 uppercase tracking-wider mb-3">{t('portal.nav.schedule', 'Schedule')}</p>
            <div className="flex flex-wrap gap-1.5">
              {sortedSchedule.map(day => (
                <span key={day} className="px-2.5 py-1 bg-primary-50 text-primary-700 border border-primary-100 rounded-full text-xs font-medium">
                  {t(`patients.days.${day}`, day)}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main content column */}
      <div className="space-y-6">

        {/* Desktop tab switcher (above content) */}
        <div className="hidden md:flex gap-2 flex-wrap">
          {[
            { id: 'history', icon: <History className="w-4 h-4" />, label: t('portal.nav.history', 'Visit History') },
            { id: 'schedule', icon: <Calendar className="w-4 h-4" />, label: t('portal.nav.schedule', 'Schedule') },
            { id: 'qr', icon: <QrCode className="w-4 h-4" />, label: t('portal.nav.qr', 'QR Code') },
            { id: 'notes', icon: <FileText className="w-4 h-4" />, label: t('portal.nav.notes', 'Doctor Notes') },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold transition-colors ${
                activeTab === tab.id
                  ? 'bg-primary-600 text-white shadow-md'
                  : 'bg-white text-surface-600 border border-surface-200 hover:bg-surface-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>

        {/* Unread Doctor Visit Alerts */}
        {unreadDoctorVisits.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 shadow-sm flex gap-3 items-start">
            <div className="p-2 bg-amber-100 rounded-xl text-amber-600 shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-amber-900 text-sm">{t('portal.new_doctor_note', 'New Message from Doctor')}</p>
              <p className="text-amber-700 text-xs mt-0.5">{t('portal.check_history_below', 'View in Doctor Notes tab')}</p>
            </div>
            <button
              onClick={() => setActiveTab('notes')}
              className="ms-auto shrink-0 text-xs font-bold text-amber-700 bg-amber-100 hover:bg-amber-200 px-3 py-1.5 rounded-lg transition-colors"
            >
              {t('common.view', 'View')}
            </button>
          </div>
        )}

        {/* Tab content based on active tab */}
        {activeTab === 'history' && (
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
                            {new Date(visit.timestamp).toLocaleDateString(i18n.language, { weekday: 'short' })} · {new Date(visit.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          <p className="text-xs text-surface-400 font-medium">
                            {visit.method === 'qr'
                              ? t('checkins.method_qr')
                              : visit.method === 'excused'
                                ? t('checkins.method_excused', 'Excused absence')
                                : t('checkins.method_manual')}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-surface-400 italic text-sm">
                  {t('portal.no_visits', 'No visits recorded yet')}
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'schedule' && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.schedule', 'My Schedule')}</h2>

            {/* Weekly Schedule */}
            <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-5">
              <h3 className="text-sm font-bold text-surface-700 mb-3">{t('patients.fields.weeklySchedule', 'Weekly Schedule')}</h3>
              {sortedSchedule.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {sortedSchedule.map(day => (
                    <span key={day} className="px-3 py-1.5 bg-primary-50 text-primary-700 border border-primary-100 rounded-full text-sm font-medium">
                      {t(`patients.days.${day}`, day)}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-surface-400 italic text-sm">{t('portal.no_schedule', 'No schedule set yet')}</p>
              )}
            </div>

            {/* Treatment Program */}
            <div className="bg-white rounded-2xl p-5 shadow-sm border border-surface-100 space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                  <FileText className="w-4 h-4" />
                </div>
                <span className="font-bold text-surface-800 text-sm">{t('portal.treatment_program', 'Treatment Program')}</span>
              </div>
              <p className="text-surface-600 text-sm leading-relaxed bg-surface-50 p-3 rounded-xl border border-surface-100 italic">
                {treatmentProgram.length > 0 
                  ? treatmentProgram.map(m => `${m.modality} ${m.durationMinutes}m`).join(' • ')
                  : t('portal.no_program_desc', 'Your personalized program is being updated by your physiotherapist.')}
              </p>
            </div>
          </section>
        )}

        {activeTab === 'qr' && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.my_qr', 'My QR Code')}</h2>
            <div className="bg-white rounded-2xl shadow-sm border border-surface-100 p-6 flex flex-col items-center gap-4">
              {profile.qrCode ? (
                <>
                  <img src={profile.qrCode} alt={t('portal.qr_alt', 'Your QR Code')} className="w-56 h-56 rounded-xl border border-surface-100 shadow-sm" />
                  <p className="text-xs text-surface-400 text-center">{t('portal.qr_hint', 'Show this QR code at the reception to check in')}</p>
                  <a
                    href={profile.qrCode}
                    download={`qr-${profile.phone}.png`}
                    className="text-sm font-semibold text-primary-600 hover:underline"
                  >
                    {t('portal.qr_download', 'Download QR Code')}
                  </a>
                </>
              ) : (
                <div className="py-12 text-center text-surface-400">
                  <QrCode className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p className="italic text-sm">{t('portal.qr_not_available', 'QR code not available yet')}</p>
                </div>
              )}
            </div>
          </section>
        )}

        {activeTab === 'notes' && (
          <section className="space-y-3">
            <h2 className="text-sm font-bold text-surface-400 uppercase tracking-widest px-1">{t('portal.doctor_notes', 'Doctor Visit Notes')}</h2>
            <div className="bg-white rounded-2xl shadow-sm border border-surface-100 overflow-hidden">
              {doctorVisitNotes.length > 0 ? (
                <div className="divide-y divide-surface-50">
                  {doctorVisitNotes.map((note, idx) => (
                    <div key={idx} className="p-4 flex gap-3">
                      <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl h-fit">
                        <Stethoscope className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="font-bold text-surface-900 text-sm">{note.doctorType}</p>
                          {!note.acknowledged && (
                            <span className="text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                              {t('portal.unread', 'Unread')}
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-surface-400 mt-0.5">
                          {new Date(note.visitDate || note.createdAt).toLocaleDateString(i18n.language)}
                        </p>
                        <p className="text-sm text-surface-600 mt-2 leading-relaxed">{note.instructions || note.body}</p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center text-surface-400 italic text-sm">
                  {t('portal.no_doctor_notes', 'No doctor visit notes recorded yet')}
                </div>
              )}
            </div>
          </section>
        )}
      </div>{/* end main content column */}
      </div>{/* end md:grid container */}
      </div>{/* end max-w-5xl outer container */}

      {/* Bottom Navigation — mobile only */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white/90 backdrop-blur-lg border-t border-surface-200 md:hidden">
        <div className="flex justify-around items-center max-w-sm mx-auto">
          <NavIcon
            icon={<History />}
            label={t('portal.nav.history', 'History')}
            active={activeTab === 'history'}
            onClick={() => setActiveTab('history')}
          />
          <NavIcon
            icon={<Calendar />}
            label={t('portal.nav.schedule', 'Schedule')}
            active={activeTab === 'schedule'}
            onClick={() => setActiveTab('schedule')}
          />
          <NavIcon
            icon={<QrCode />}
            label={t('portal.nav.qr', 'QR Code')}
            active={activeTab === 'qr'}
            onClick={() => setActiveTab('qr')}
          />
          <NavIcon
            icon={<Activity />}
            label={t('portal.nav.notes', 'Notes')}
            active={activeTab === 'notes'}
            onClick={() => setActiveTab('notes')}
          />
        </div>
      </div>

      <ChangePasswordModal isOpen={showChangePw} onClose={() => setShowChangePw(false)} />
    </div>
  );
};

const NavIcon = ({ icon, label, active, onClick }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all ${
      active ? 'bg-primary-600 text-white shadow-lg shadow-primary-200' : 'text-surface-400 hover:bg-surface-100'
    }`}
  >
    {React.cloneElement(icon, { size: 20 })}
    <span className="text-[9px] font-bold uppercase tracking-wide">{label}</span>
  </button>
);

export default PatientPortal;
