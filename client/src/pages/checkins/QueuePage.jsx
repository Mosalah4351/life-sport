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
import BackButton from '../../components/atoms/BackButton';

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
          <BackButton to="/checkins" />
          <div>
            <h1 className="text-3xl font-bold text-surface-900">{t('checkins.sync_queue_title')}</h1>
            <p className="text-surface-500 mt-1">{t('checkins.sync_queue_subtitle')}</p>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="bg-white rounded-2xl border border-surface-200 p-12 text-center">
            <div className="w-16 h-16 bg-surface-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-surface-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-surface-600 font-medium">{t('checkins.no_failed_syncs')}</p>
            <Button onClick={() => navigate('/checkins')} variant="secondary" className="mt-4">
              {t('checkins.back_to_scanning')}
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden shadow-sm">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-surface-50 border-b border-surface-200">
                  <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">
                    {t('patients.name')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">
                    {t('checkins.scanned_at')}
                  </th>
                  <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">
                    {t('checkins.failure_reason')}
                  </th>
                  <th className="px-6 py-4 text-end text-xs font-bold text-surface-500 uppercase tracking-wider">
                    {t('common.actions')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-surface-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <p className="font-bold text-surface-900">{item.patientName || item.patientId}</p>
                      <Badge variant="secondary" size="sm" className="mt-1">
                        {t(`checkins.method_${item.method}`)}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-sm text-surface-500">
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
