import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import offlineQueue from '../../services/offlineQueue';
import checkinService from '../../services/checkinService';
import { fetchPendingCount } from '../../store/slices/checkinSlice';
import Button from '../../components/atoms/Button';
import Badge from '../../components/atoms/Badge';
import OverrideModal from '../../components/checkins/OverrideModal';

/**
 * Queue Resolution Page.
 * D-05c: Listing failed check-ins for manual resolution.
 */
const QueuePage = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resolving, setResolving] = useState(null); // ID of item being resolved
  const [showOverride, setShowOverride] = useState(null); // Item being overridden

  const loadItems = async () => {
    setLoading(true);
    const failed = await offlineQueue.getFailed();
    setItems(failed);
    setLoading(false);
  };

  useEffect(() => {
    loadItems();
  }, []);

  const handleDiscard = async (id) => {
    await offlineQueue.remove(id);
    await loadItems();
    dispatch(fetchPendingCount());
  };

  const handleRetryOverride = async (reason) => {
    if (!showOverride) return;
    
    setResolving(showOverride.id);
    try {
      const result = await checkinService.checkIn(
        showOverride.patientId, 
        showOverride.method, 
        reason
      );
      
      if (result.status === 'success') {
        await offlineQueue.remove(showOverride.id);
        setShowOverride(null);
        await loadItems();
        dispatch(fetchPendingCount());
      }
    } catch (err) {
      console.error('Retry failed:', err);
    } finally {
      setResolving(null);
    }
  };

  if (loading) return <div className="p-8 text-center">{t('common.loading')}</div>;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center gap-4 mb-8">
          <button 
            onClick={() => navigate('/checkins')}
            className="p-2 hover:bg-slate-100 rounded-full text-slate-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{t('checkins.sync_queue_title')}</h1>
            <p className="text-slate-500 mt-1">{t('checkins.sync_queue_subtitle')}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-slate-600 font-medium">{t('checkins.no_failed_syncs')}</p>
            <Button onClick={() => navigate('/checkins')} variant="secondary" className="mt-4">
              {t('checkins.back_to_scanning')}
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('patients.name')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('checkins.scanned_at')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('checkins.failure_reason')}
                  </th>
                  <th className="px-6 py-4 text-end text-xs font-bold text-slate-500 uppercase tracking-wider">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-slate-900">{item.patientName || item.patientId}</p>
                      <Badge variant="secondary" size="sm" className="mt-1">
                        {t(`checkins.method_${item.method}`)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-500">
                      {new Date(item.scannedAt).toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="error" size="sm">
                        {item.lastError === 'zero_balance' 
                          ? t('checkins.blocked_reasons.zero_balance') 
                          : item.lastError}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-end">
                      <div className="flex justify-end gap-2">
                        {item.lastError !== 'zero_balance' && (
                          <Button 
                            size="sm" 
                            variant="primary" 
                            onClick={() => setShowOverride(item)}
                            loading={resolving === item.id}
                          >
                            {t('checkins.retry_with_override')}
                          </Button>
                        )}
                        <Button 
                          size="sm" 
                          variant="secondary" 
                          onClick={() => handleDiscard(item.id)}
                          disabled={resolving === item.id}
                        >
                          {t('common.discard')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <OverrideModal
        isOpen={!!showOverride}
        warnings={showOverride?.lastError ? showOverride.lastError.split(',') : []}
        loading={resolving === showOverride?.id}
        onClose={() => setShowOverride(null)}
        onConfirm={handleRetryOverride}
      />
    </div>
  );
};

export default QueuePage;
