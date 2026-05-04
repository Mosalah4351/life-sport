import React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Info, AlertTriangle, UserMinus } from 'lucide-react';
import { useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { acknowledgeAlert } from '../../store/slices/alertSlice';

const AlertToast = ({ alert }) => {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();

  const handleAcknowledge = () => {
    dispatch(acknowledgeAlert(alert._id));
  };

  const getSeverityClasses = (severity) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-50 text-red-900 border-red-200';
      case 'warning':
        return 'bg-amber-50 text-amber-900 border-amber-200';
      case 'info':
      default:
        return 'bg-blue-50 text-blue-900 border-blue-200';
    }
  };

  const getIcon = (type, severity) => {
    if (type === 'absence') return <UserMinus className="w-5 h-5 text-amber-600" />;
    switch (severity) {
      case 'critical': return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'warning': return <AlertTriangle className="w-5 h-5 text-amber-600" />;
      case 'info':
      default: return <Info className="w-5 h-5 text-blue-600" />;
    }
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 50, scale: 0.9 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
      className={`pointer-events-auto w-full max-w-sm rounded-lg border p-4 shadow-lg ring-1 ring-black/5 ${getSeverityClasses(alert.severity)}`}
    >
      <div className="flex items-start gap-3">
        <div className="flex-shrink-0 mt-0.5">
          {getIcon(alert.type, alert.severity)}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">
            {alert.patientName && <span className="font-bold">{alert.patientName}: </span>}
            {i18n.language === 'ar' ? (alert.messageAr || alert.message) : (alert.message || t(`alerts.${alert.type}`, alert.type))}
          </p>
        </div>
        <div className="flex flex-shrink-0 gap-2">
          {alert.status === 'active' && (
            <button
              onClick={handleAcknowledge}
              className="text-xs font-semibold px-2 py-1 rounded bg-white/50 hover:bg-white/80 transition-colors"
            >
              {t('common.acknowledge', 'Acknowledge')}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};

export default AlertToast;
