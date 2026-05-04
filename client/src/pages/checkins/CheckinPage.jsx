import React, { useState, useEffect } from 'react';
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

/**
 * Check-in Page.
 * CHK-01, CHK-03: Primary entry point for receptionist to perform check-ins.
 */
const CheckinPage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  
  const { 
    status, 
    currentPatient, 
    warnings, 
    pendingSyncCount,
    error,
    attendance,
    isSyncing
  } = useSelector((state) => state.checkin);
  const { user } = useSelector((state) => state.auth);

  const [activeTab, setActiveTab] = useState('qr'); // 'qr' | 'manual'
  const [targetPatientId, setTargetPatientId] = useState(null);
  const scanInProgress = React.useRef(false);
  const scanLock = React.useRef(false); // replaces window.__SCAN_LOCK
  const lastScannedId = React.useRef(null);
  const lastScannedAt = React.useRef(0);
  const lastInteractionAt = React.useRef(0);

  // Mount/Unmount tracking for debugging


  // Load initial pending count
  useEffect(() => {
    dispatch(fetchPendingCount());
    
    // Auto-sync attempt on mount
    if (navigator.onLine && !isSyncing) {
      dispatch(syncOfflineQueue());
    }

    // Window online listener for auto-sync
    const handleOnline = () => {
      if (!isSyncing) dispatch(syncOfflineQueue());
    };
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, [dispatch, isSyncing]);

  // Handle Scan
  const handleScan = React.useCallback((patientId) => {
    // Ref-based lock to prevent parallel scan races
    if (scanLock.current || status !== 'idle') return;
    
    const now = Date.now();
    // Interaction guard: ignore everything for 1 second after a manual reset/close
    if (now - lastInteractionAt.current < 1000) {
      return;
    }
    
    // Trim whitespace/newlines
    let cleanId = patientId?.trim();
    if (!cleanId) return;

    // Smart Extraction
    if (cleanId.includes('/')) {
      const parts = cleanId.split('/');
      const filteredParts = parts.filter(p => p.length > 0);
      cleanId = filteredParts[filteredParts.length - 1];
    }

    // Cooldown check: ignore same ID within 3 seconds
    if (cleanId === lastScannedId.current && (now - lastScannedAt.current) < 3000) {
      return;
    }

    lastScannedId.current = cleanId;
    lastScannedAt.current = now;
    
    scanLock.current = true;
    setTargetPatientId(cleanId);
    dispatch(performCheckin({ patientId: cleanId, method: 'qr' }));
  }, [status, dispatch]);

  // Release scan lock when check-in returns to idle
  useEffect(() => {
    if (status === 'idle') {
      scanLock.current = false;
    }
  }, [status]);

  // Handle Manual Selection
  const handleManualSelect = (patient) => {
    if (scanInProgress.current) return;
    setTargetPatientId(patient.id);
    dispatch(performCheckin({ patientId: patient.id, method: 'manual' }));
  };

  // Handle Override
  const handleOverride = (reason) => {
    dispatch(performCheckin({ 
      patientId: targetPatientId, 
      method: activeTab, 
      override: reason 
    }));
  };

  // Effect to handle clinical modal trigger (D-02, D-04)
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
    // Standard "Next" button resets everything
    lastInteractionAt.current = Date.now();
    dispatch(resetCheckin());
    dispatch(resetClinicalSession());
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 gap-4">
          <div>
            <BackButton to="/" className="mb-4" />
            <h1 className="text-3xl font-bold text-surface-900">{t('checkins.title')}</h1>
            <p className="text-surface-500 mt-1">{t('checkins.subtitle')}</p>
          </div>
          
          {pendingSyncCount > 0 && (
            <Link to="/checkins/queue">
              <Badge variant="warning" className="cursor-pointer hover:bg-amber-100 p-2 text-sm flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {pendingSyncCount} {t('checkins.pending_sync')}
              </Badge>
            </Link>
          )}
        </div>

        {/* Tabs */}
        <div className="flex p-1 bg-surface-100 rounded-xl mb-8">
          <button
            onClick={() => setActiveTab('qr')}
            className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
              activeTab === 'qr' ? 'bg-white shadow-sm text-primary-600' : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            {t('checkins.tab_qr')}
          </button>
          <button
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-3 px-4 rounded-lg font-medium transition-all ${
              activeTab === 'manual' ? 'bg-white shadow-sm text-primary-600' : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            {t('checkins.tab_manual')}
          </button>
        </div>

        {/* Content */}
        <div className="min-h-[400px]">
          {activeTab === 'qr' ? (
            <div className={status === 'success' || status === 'queued' ? 'hidden' : 'block'}>
              <Scanner onScan={handleScan} active={status === 'idle' || status === 'loading'} />
            </div>
          ) : (
            <ManualSearch onSelect={handleManualSelect} />
          )}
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
            <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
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
