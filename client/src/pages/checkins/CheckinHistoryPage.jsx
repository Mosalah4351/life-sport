import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useGetCheckinHistoryQuery } from '../../store/api/dashboardApi';
import { Clock, ArrowLeft, ArrowRight, User, DollarSign, FilterX } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import BackButton from '../../components/atoms/BackButton';

const CheckinHistoryPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const filter = searchParams.get('filter');
  const [page, setPage] = useState(1);
  const isRTL = i18n.language === 'ar';

  const { data, isLoading, isFetching, error } = useGetCheckinHistoryQuery({ page, limit: 20, filter });

  if (isLoading) return (
    <div className="p-8 flex justify-center items-center h-64">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
    </div>
  );

  if (error) return (
    <div className="p-8 text-red-500 bg-red-50 rounded-lg max-w-4xl mx-auto mt-8 shadow-sm border border-red-100">
      <h3 className="font-bold text-lg mb-2">{t('common.error', 'Error')}</h3>
      <p>
        {error.data?.error || error.message || t('common.unknown_error', 'Unknown error')}
      </p>
      <Button 
        variant="secondary" 
        className="mt-4"
        onClick={() => navigate('/')}
      >
        {t('common.back_to_dashboard', 'Back to Dashboard')}
      </Button>
    </div>
  );

  const { history, pagination } = data;

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center gap-4 mb-2">
        <BackButton to="/" />
        <div>
          <h1 className="text-3xl font-bold text-surface-900">{t('dashboard.checkin_history', 'Check-in History')}</h1>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-surface-500">{t('dashboard.history_subtitle', 'Comprehensive log of all patient attendances')}</p>
            {filter === 'today' && (
              <div className="flex items-center gap-1.5 bg-blue-50 text-blue-700 px-2.5 py-0.5 rounded-full text-xs font-bold border border-blue-100 uppercase tracking-wider animate-pulse">
                <Clock size={12} />
                {t('dashboard.today_checkins', "Today's Check-ins")}
                <button 
                  onClick={() => {
                    searchParams.delete('filter');
                    setSearchParams(searchParams);
                  }}
                  className="hover:text-blue-900 ml-1"
                >
                  <FilterX size={14} />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-surface-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-surface-50 border-b border-surface-200">
                <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">{t('patients.fields.name')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">{t('checkins.scanned_at')}</th>
                <th className="px-6 py-4 text-start text-xs font-bold text-surface-500 uppercase tracking-wider">{t('checkins.session.treatment_program')}</th>
                <th className="px-6 py-4 text-end text-xs font-bold text-surface-500 uppercase tracking-wider">{t('dashboard.revenue', 'Revenue')}</th>
                <th className="px-6 py-4 text-end text-xs font-bold text-surface-500 uppercase tracking-wider">{t('common.action')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-100">
              {history.map((ci) => (
                <tr
                  key={ci._id}
                  onClick={() => navigate(`/dashboard/patients/${ci.patientId._id || ci.patientId}`)}
                  className="hover:bg-surface-50/50 transition-colors cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary-50 text-primary-600 flex items-center justify-center font-bold text-xs">
                        {ci.patientName?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-bold text-surface-900">{ci.patientName}</p>
                        <p className="text-[10px] text-surface-500">{ci.patientPhone}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-surface-700">
                      {new Date(ci.timestamp).toLocaleDateString(i18n.language)}
                    </div>
                    <div className="text-[10px] text-surface-400 font-bold uppercase">
                      {new Date(ci.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {ci.modalities?.length > 0 ? ci.modalities.map((m, idx) => (
                        <span key={idx} className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded border border-primary-100 font-medium">
                          {m}
                        </span>
                      )) : (
                        <span className="text-xs text-surface-400 italic">{t('common.none', 'None')}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-end">
                    <span className="font-bold text-emerald-600">+{ci.revenue?.toLocaleString()} EGP</span>
                    <p className="text-[10px] text-surface-400 uppercase font-bold tracking-tighter">
                      {ci.method === 'qr'
                        ? t('checkins.method_qr')
                        : ci.method === 'excused'
                          ? t('checkins.method_excused', 'Excused absence')
                          : t('checkins.method_manual')}
                    </p>
                  </td>
                  <td className="px-6 py-4 text-end">
                    <span className="text-xs font-bold text-primary-600 uppercase">
                      {t('common.view', 'View')}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.pages > 1 && (
          <div className="px-6 py-4 bg-surface-50 border-t border-surface-200 flex items-center justify-between">
            <p className="text-sm text-surface-500">
              {t('common.page', 'Page')} {pagination.page} {t('common.of', 'of')} {pagination.pages}
            </p>
            <div className="flex gap-2">
              <Button 
                variant="secondary" 
                size="sm" 
                disabled={page === 1 || isFetching}
                onClick={() => setPage(p => p - 1)}
              >
                <ArrowLeft size={16} className={isRTL ? 'rotate-180' : ''} />
              </Button>
              <Button 
                variant="secondary" 
                size="sm" 
                disabled={page === pagination.pages || isFetching}
                onClick={() => setPage(p => p + 1)}
              >
                <ArrowRight size={16} className={isRTL ? 'rotate-180' : ''} />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckinHistoryPage;
