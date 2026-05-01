import React, { useRef, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { AlertCircle, AlertTriangle, Info, CheckCircle, X } from 'lucide-react';
import { resolveAlert } from '../../store/slices/alertSlice';

const ICONS = {
  critical: <AlertCircle className="w-5 h-5 text-red-500" />,
  warning: <AlertTriangle className="w-5 h-5 text-amber-500" />,
  info: <Info className="w-5 h-5 text-blue-500" />,
  success: <CheckCircle className="w-5 h-5 text-green-500" />
};

export default function AlertPopover({ isOpen, onClose }) {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  const popoverRef = useRef(null);
  
  const alerts = useSelector((state) => state.alerts.items);
  // Show active alerts and recently resolved ones (max 5)
  const displayAlerts = alerts.slice(0, 5);

  useEffect(() => {
    function handleClickOutside(event) {
      if (popoverRef.current && !popoverRef.current.contains(event.target)) {
        onClose();
      }
    }
    
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div 
      ref={popoverRef}
      className="absolute top-12 end-0 w-80 bg-white rounded-lg shadow-xl border border-surface-200 z-50 overflow-hidden flex flex-col"
    >
      <div className="bg-surface-50 px-4 py-3 border-b border-surface-200 flex items-center justify-between">
        <h3 className="font-semibold text-surface-800">{t('alerts.notifications', 'Notifications')}</h3>
        <button 
          onClick={onClose}
          className="text-surface-400 hover:text-surface-600 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
      
      <div className="max-h-96 overflow-y-auto">
        {displayAlerts.length === 0 ? (
          <div className="p-6 text-center text-surface-500 text-sm">
            {t('alerts.empty', 'No notifications right now.')}
          </div>
        ) : (
          <div className="divide-y divide-surface-100">
            {displayAlerts.map(alert => {
              const message = i18n.language === 'ar' && alert.messageAr ? alert.messageAr : alert.message;
              const isRtl = i18n.dir() === 'rtl';
              const dateLocale = i18n.language === 'ar' ? ar : enUS;
              
              const patientName = alert.patientId?.name || alert.patientName;
              const patientPhone = alert.patientId?.phone || '';
              
              return (
                <div 
                  key={alert._id} 
                  className={`p-4 hover:bg-surface-50 transition-colors ${alert.status === 'active' ? 'bg-white' : 'bg-surface-50/50 opacity-75'}`}
                >
                  <div className="flex gap-3 items-start">
                    <div className="shrink-0 mt-0.5">
                      {ICONS[alert.severity] || ICONS.info}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm text-surface-800 ${alert.status === 'active' ? 'font-medium' : ''}`}>
                        {message}
                      </p>
                      
                      {patientName && (
                        <p className="text-xs text-surface-500 mt-1 truncate">
                          {patientName} {patientPhone && `• ${patientPhone}`}
                        </p>
                      )}
                      
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-[11px] text-surface-400">
                          {formatDistanceToNow(new Date(alert.createdAt || alert.timestamp || Date.now()), { addSuffix: true, locale: dateLocale })}
                        </span>
                        
                        {alert.status === 'active' && alert.type === 'absence' && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => dispatch(resolveAlert({ alertId: alert._id, action: 'contacted' }))}
                              className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                            >
                              {t('alerts.action_contacted', 'Contacted')}
                            </button>
                          </div>
                        )}
                        {alert.status === 'active' && alert.type !== 'absence' && (
                          <button
                            onClick={() => dispatch(resolveAlert({ alertId: alert._id, action: 'dismissed' }))}
                            className="text-xs text-surface-500 hover:text-surface-700 font-medium"
                          >
                            {t('alerts.action_dismiss', 'Dismiss')}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      
      {/* Removed View All Activity since there is no alerts page yet */}
    </div>
  );
}
