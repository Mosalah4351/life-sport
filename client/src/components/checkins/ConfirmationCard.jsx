import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Badge from '../atoms/Badge';

/**
 * Confirmation Card for successful check-ins.
 * D-03: Shows patient name + new balance + alerts.
 */
const ConfirmationCard = ({ patient, status, onDismiss }) => {
  const { t } = useTranslation();

  useEffect(() => {
    const timer = setTimeout(onDismiss, 3000);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const isQueued = status === 'queued';

  return (
    <div className="fixed top-24 left-1/2 -translate-x-1/2 w-[90%] max-w-md bg-white rounded-2xl shadow-2xl border-2 border-primary-500 p-6 flex flex-col items-center animate-in fade-in zoom-in duration-300 z-50">
      <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
        {isQueued ? (
          <svg className="w-8 h-8 text-green-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ) : (
          <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        )}
      </div>

      <h3 className="text-xl font-bold text-slate-900 mb-1">{patient.name}</h3>
      <p className="text-slate-600 mb-4">
        {isQueued ? t('checkins.queued_successfully') : t('checkins.checked_in_successfully')}
      </p>

      <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-full border border-slate-100">
        <span className="text-sm font-medium text-slate-500">{t('patients.sessionBalance')}:</span>
        <Badge 
          variant={patient.sessionBalance <= 2 ? (patient.sessionBalance === 0 ? 'error' : 'warning') : 'success'}
        >
          {patient.sessionBalance}
        </Badge>
      </div>

      {isQueued && (
        <Badge variant="warning" className="mt-4">
          {t('checkins.will_sync_on_reconnect')}
        </Badge>
      )}
    </div>
  );
};

export default ConfirmationCard;
