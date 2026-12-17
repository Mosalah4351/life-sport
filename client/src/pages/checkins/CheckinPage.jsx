import React, { useState, useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import {
  performCheckin,
  resetCheckin,
  fetchPendingCount,
  syncOfflineQueue
} from '../../store/slices/checkinSlice';

import Scanner from '../../components/checkins/Scanner';
import ManualSearch from '../../components/checkins/ManualSearch';
import ConfirmationCard from '../../components/checkins/ConfirmationCard';
import OverrideModal from '../../components/checkins/OverrideModal';
import CheckinClinicalModal from '../../components/clinical/CheckinClinicalModal';
import SessionClinicalSummary from '../../components/clinical/SessionClinicalSummary';
import { fetchClinicalSession, openModal, resetClinicalSession } from '../../store/slices/clinicalSlice';
import Modal from '../../components/atoms/Modal';
import Button from '../../components/atoms/Button';
import Badge from '../../components/atoms/Badge';
import BackButton from '../../components/atoms/BackButton';
import {
  Calendar,
  CheckCircle2,
  Clock,
  UserX,
  QrCode,
  Search,
  Users,
  Activity,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';

const CheckinPage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();

  const {
    status,
    currentPatient,
    warnings,
    pendingSyncCount,
    error,
    isSyncing
  } = useSelector((state) => state.checkin);
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('qr');
  const [targetPatientId, setTargetPatientId] = useState(null);
  const [manualInputId, setManualInputId] = useState('');
  const [recentCheckins, setRecentCheckins] = useState([]);
  const scanInProgress = React.useRef(false);
  const scanLock = React.useRef(false);
  const lastScannedId = React.useRef(null);
  const lastScannedAt = React.useRef(0);
  const lastInteractionAt = React.useRef(0);

  const today = useMemo(() => {
    const d = new Date();
    const dayName = format(d, 'EEEE');
    const dateStr = format(d, 'MMMM d, yyyy');
    return { dayName, dateStr, full: `${dayName}, ${dateStr}` };
  }, []);

  const stats = useMemo(() => {
    const checkedIn = recentCheckins.length;
    return {
      total: checkedIn,
      checkedIn,
      scheduled: 0,
      noShows: 0
    };
  }, [recentCheckins]);

  useEffect(() => {
    dispatch(fetchPendingCount());
    if (navigator.onLine && !isSyncing) {
      dispatch(syncOfflineQueue());
    }
    const handleOnline = () => {
      if (!isSyncing) dispatch(syncOfflineQueue());
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [dispatch, isSyncing]);

  const handleScan = React.useCallback((patientId) => {
    if (scanLock.current || status !== 'idle') return;

    const now = Date.now();
    if (now - lastInteractionAt.current < 1000) return;

    let cleanId = patientId?.trim();
    if (!cleanId) return;

    if (cleanId.includes('/')) {
      const parts = cleanId.split('/');
      const filteredParts = parts.filter(p => p.length > 0);
      cleanId = filteredParts[filteredParts.length - 1];
    }

    if (cleanId === lastScannedId.current && (now - lastScannedAt.current) < 3000) return;

    lastScannedId.current = cleanId;
    lastScannedAt.current = now;

    scanLock.current = true;
    setTargetPatientId(cleanId);
    dispatch(performCheckin({ patientId: cleanId, method: 'qr' }));
  }, [status, dispatch]);

  useEffect(() => {
    if (status === 'idle') {
      scanLock.current = false;
    }
  }, [status]);

  const handleManualSelect = (patient) => {
    if (scanInProgress.current) return;
    setTargetPatientId(patient.id);
    dispatch(performCheckin({ patientId: patient.id, method: 'manual' }));
  };

  const handleManualIdSubmit = (e) => {
    e.preventDefault();
    if (!manualInputId.trim()) return;
    handleScan(manualInputId.trim());
    setManualInputId('');
  };

  const handleOverride = (reason) => {
    dispatch(performCheckin({
      patientId: targetPatientId,
      method: activeTab,
      override: reason
    }));
  };

  useEffect(() => {
    const isClinicalUser = user?.role === 'admin' || user?.role === 'physio';
    const isBlockedByDoc = status === 'blocked' && error?.reason === 'unread_doctor_notes';
    const activePatientId = targetPatientId || currentPatient?.id;

    if (isClinicalUser && (status === 'success' || isBlockedByDoc) && activePatientId) {
      dispatch(fetchClinicalSession(activePatientId)).unwrap().then((payload) => {
        const hasData = payload.clinicalNotes?.length > 0 ||
                        payload.doctorVisitNotes?.length > 0 ||
                        payload.treatmentProgram?.length > 0;
        if (hasData) {
          dispatch(openModal());
        }
      }).catch(err => console.error("Failed to fetch session", err));
    }
  }, [status, user, error, targetPatientId, currentPatient, dispatch]);

  const handleClose = () => {
    lastInteractionAt.current = Date.now();
    if (currentPatient) {
      setRecentCheckins(prev => {
        const entry = {
          id: currentPatient.id,
          name: currentPatient.name,
          phone: currentPatient.phone,
          time: format(new Date(), 'HH:mm'),
          status: status === 'queued' ? 'queued' : 'checked_in'
        };
        return [entry, ...prev].slice(0, 10);
      });
    }
    dispatch(resetCheckin());
    dispatch(resetClinicalSession());
  };

  const statCards = [
    {
      key: 'total',
      label: t('checkins.total_today'),
      value: stats.total,
      icon: Users,
      bg: 'bg-teal-50',
      iconBg: 'bg-teal-100',
      iconColor: 'text-teal-600'
    },
    {
      key: 'checkedIn',
      label: t('checkins.checked_in'),
      value: stats.checkedIn,
      icon: CheckCircle2,
      bg: 'bg-green-50',
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600'
    },
    {
      key: 'scheduled',
      label: t('checkins.scheduled'),
      value: stats.scheduled,
      icon: Clock,
      bg: 'bg-blue-50',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600'
    },
    {
      key: 'noShows',
      label: t('checkins.no_shows'),
      value: stats.noShows,
      icon: UserX,
      bg: 'bg-red-50',
      iconBg: 'bg-red-100',
      iconColor: 'text-red-600'
    }
  ];

  return (
    <div className="min-h-screen bg-surface-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Header */}
        <div className="mb-8">
          <BackButton to="/" className="mb-4" />
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-surface-900">{t('checkins.title')}</h1>
              <p className="text-surface-500 mt-1">
                {t('checkins.today_schedule')} — {today.full}
              </p>
            </div>
            {pendingSyncCount > 0 && (
              <Link to="/checkins/queue">
                <Badge variant="warning" className="cursor-pointer hover:bg-amber-100 p-2 text-sm flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  {pendingSyncCount} {t('checkins.pending_sync')}
                </Badge>
              </Link>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.key}
                className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-3 shadow-sm"
              >
                <div className={`w-11 h-11 ${card.iconBg} rounded-full flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${card.iconColor}`} />
                </div>
                <div className="min-w-0">
                  <p className="text-2xl font-bold text-surface-900 leading-none">{card.value}</p>
                  <p className="text-xs text-surface-500 mt-1 truncate">{card.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Two-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column — Today's Schedule */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
            <div className="px-5 py-4 border-b border-surface-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-surface-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-primary-500" />
                {t('checkins.today_schedule')}
              </h2>
              {recentCheckins.length > 0 && (
                <Badge variant="info" size="sm">{recentCheckins.length} {t('checkins.checked_in')}</Badge>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-surface-200 text-left">
                    <th className="px-5 py-3 font-medium text-surface-500">{t('checkins.time', 'Time')}</th>
                    <th className="px-5 py-3 font-medium text-surface-500">{t('checkins.patient', 'Patient')}</th>
                    <th className="px-5 py-3 font-medium text-surface-500 hidden sm:table-cell">{t('checkins.treatment', 'Treatment')}</th>
                    <th className="px-5 py-3 font-medium text-surface-500 hidden md:table-cell">{t('checkins.therapist', 'Therapist')}</th>
                    <th className="px-5 py-3 font-medium text-surface-500">{t('checkins.status', 'Status')}</th>
                    <th className="px-5 py-3 font-medium text-surface-500 text-right">{t('checkins.action', 'Action')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {/* Current check-in result row */}
                  {(status === 'success' || status === 'queued') && currentPatient && (
                    <tr className="bg-primary-50/40">
                      <td className="px-5 py-3 text-surface-600 font-mono">
                        {format(new Date(), 'HH:mm')}
                      </td>
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-semibold text-surface-900">{currentPatient.name}</p>
                          <p className="text-xs text-surface-500 font-mono" dir="ltr">{currentPatient.id}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-surface-600 hidden sm:table-cell">—</td>
                      <td className="px-5 py-3 text-surface-600 hidden md:table-cell">—</td>
                      <td className="px-5 py-3">
                        <Badge variant={status === 'queued' ? 'warning' : 'success'} size="sm">
                          {status === 'queued' ? t('checkins.queued', 'Queued') : t('checkins.checked_in')}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-green-600 font-medium text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          {t('checkins.done', 'Done')}
                        </span>
                      </td>
                    </tr>
                  )}

                  {/* Recently checked-in rows */}
                  {recentCheckins.map((entry) => (
                    <tr key={entry.id + entry.time} className="hover:bg-surface-50 transition-colors">
                      <td className="px-5 py-3 text-surface-600 font-mono">{entry.time}</td>
                      <td className="px-5 py-3">
                        <div>
                          <p className="font-semibold text-surface-900">{entry.name}</p>
                          <p className="text-xs text-surface-500 font-mono" dir="ltr">{entry.phone || entry.id}</p>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-surface-600 hidden sm:table-cell">—</td>
                      <td className="px-5 py-3 text-surface-600 hidden md:table-cell">—</td>
                      <td className="px-5 py-3">
                        <Badge variant={entry.status === 'checked_in' ? 'success' : 'warning'} size="sm">
                          {entry.status === 'checked_in' ? t('checkins.checked_in') : t('checkins.queued', 'Queued')}
                        </Badge>
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span className="inline-flex items-center gap-1 text-green-600 font-medium text-sm">
                          <CheckCircle2 className="w-4 h-4" />
                          {t('checkins.done', 'Done')}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {/* Empty state */}
                  {!currentPatient && recentCheckins.length === 0 && (
                    <tr>
                      <td colSpan="6" className="px-5 py-12 text-center">
                        <div className="flex flex-col items-center gap-3">
                          <div className="w-12 h-12 bg-surface-100 rounded-full flex items-center justify-center">
                            <Calendar className="w-6 h-6 text-surface-400" />
                          </div>
                          <div>
                            <p className="text-surface-600 font-medium">{t('checkins.no_checkins_today', 'No check-ins yet today')}</p>
                            <p className="text-sm text-surface-500 mt-1">{t('checkins.scan_qr_hint')}</p>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Right Column — QR Check-In Panel */}
          <div className="space-y-5">
            {/* QR Scanner Card */}
            <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-surface-200">
                <h2 className="text-lg font-semibold text-surface-900 flex items-center gap-2">
                  <QrCode className="w-5 h-5 text-primary-500" />
                  {t('checkins.qr_checkin')}
                </h2>
              </div>

              <div className="p-5 space-y-4">
                {/* Tab Toggle */}
                <div className="flex p-1 bg-surface-100 rounded-lg">
                  <button
                    onClick={() => setActiveTab('qr')}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                      activeTab === 'qr'
                        ? 'bg-white shadow-sm text-primary-600'
                        : 'text-surface-500 hover:text-surface-700'
                    }`}
                  >
                    <QrCode className="w-4 h-4" />
                    {t('checkins.tab_qr')}
                  </button>
                  <button
                    onClick={() => setActiveTab('manual')}
                    className={`flex-1 py-2 px-3 rounded-md text-sm font-medium transition-all flex items-center justify-center gap-1.5 ${
                      activeTab === 'manual'
                        ? 'bg-white shadow-sm text-primary-600'
                        : 'text-surface-500 hover:text-surface-700'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                    {t('checkins.tab_manual')}
                  </button>
                </div>

                {/* Scanner Area */}
                <div className={`min-h-[200px] ${status === 'success' || status === 'queued' ? 'hidden' : 'block'}`}>
                  {activeTab === 'qr' ? (
                    <Scanner onScan={handleScan} active={status === 'idle' || status === 'loading'} />
                  ) : (
                    <div className="space-y-3">
                      <ManualSearch onSelect={handleManualSelect} />
                    </div>
                  )}
                </div>

                {/* Manual ID Input */}
                {activeTab === 'qr' && (status === 'idle' || status === 'loading') && (
                  <form onSubmit={handleManualIdSubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={manualInputId}
                      onChange={(e) => setManualInputId(e.target.value)}
                      placeholder={t('checkins.enter_patient_id')}
                      className="flex-1 px-3 py-2 text-sm rounded-lg border border-surface-200 bg-white text-surface-900 placeholder:text-surface-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      size="md"
                      disabled={!manualInputId.trim() || status === 'loading'}
                      loading={status === 'loading'}
                    >
                      <Activity className="w-4 h-4" />
                      {t('checkins.check_in_patient')}
                    </Button>
                  </form>
                )}

                {/* Loading State */}
                {status === 'loading' && (
                  <div className="flex items-center justify-center gap-3 py-6 text-primary-600">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span className="text-sm font-medium">{t('checkins.processing', 'Processing...')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Recently Checked In */}
            <div className="bg-white rounded-xl border border-surface-200 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-surface-200">
                <h2 className="text-sm font-semibold text-surface-900 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-primary-500" />
                  {t('checkins.recently_checked_in')}
                </h2>
              </div>

              <div className="divide-y divide-surface-100 max-h-64 overflow-y-auto">
                {recentCheckins.length === 0 ? (
                  <div className="px-5 py-6 text-center">
                    <p className="text-sm text-surface-500">{t('checkins.no_checkins_today')}</p>
                  </div>
                ) : (
                  recentCheckins.map((entry) => (
                    <div key={entry.id + '-recent-' + entry.time} className="px-5 py-3 flex items-center justify-between hover:bg-surface-50 transition-colors">
                      <div className="min-w-0">
                        <p className="font-medium text-surface-900 text-sm truncate">{entry.name}</p>
                        <p className="text-xs text-surface-500" dir="ltr">{entry.time}</p>
                      </div>
                      <Badge variant={entry.status === 'checked_in' ? 'success' : 'warning'} size="sm">
                        {entry.status === 'checked_in' ? t('checkins.done', 'Done') : t('checkins.queued', 'Queued')}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Popups & Modals */}
      {(status === 'success' || status === 'queued') && currentPatient && (
        <div className="space-y-4">
          <ConfirmationCard
            patient={currentPatient}
            status={status}
            onDismiss={handleClose}
          />
          <SessionClinicalSummary />
        </div>
      )}

      <CheckinClinicalModal
        patientId={targetPatientId || currentPatient?.id}
      />

      <OverrideModal
        isOpen={status === 'warn'}
        warnings={warnings}
        loading={status === 'loading'}
        onClose={() => dispatch(resetCheckin())}
        onConfirm={handleOverride}
      />

      <Modal
        isOpen={status === 'blocked' && error?.reason !== 'unread_doctor_notes'}
        onClose={() => dispatch(resetCheckin())}
        title={t('checkins.checkin_blocked')}
      >
        <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center gap-4 mb-6">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center shrink-0">
            <UserX className="w-6 h-6 text-red-600" />
          </div>
          <div>
            <p className="font-bold text-red-900">{t(`checkins.blocked_reasons.${error?.reason || 'unknown'}`)}</p>
            <p className="text-sm text-red-700">{t('checkins.top_up_required')}</p>
          </div>
        </div>
        <Button onClick={() => dispatch(resetCheckin())} variant="secondary" className="w-full">
          {t('common.close')}
        </Button>
      </Modal>

      {status === 'error' && (
        <Modal
          isOpen={true}
          onClose={() => dispatch(resetCheckin())}
          title={t('common.error')}
        >
          <p className="text-surface-600 mb-6">{error?.message || error?.error || t('common.unknown_error')}</p>
          <Button onClick={() => dispatch(resetCheckin())} variant="primary" className="w-full">
            {t('common.retry')}
          </Button>
        </Modal>
      )}
    </div>
  );
};

export default CheckinPage;
