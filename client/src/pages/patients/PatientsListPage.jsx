import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { Search, X, ChevronLeft, ChevronRight, Users } from 'lucide-react';
import { patientService } from '../../services/patientService';
import Button from '../../components/atoms/Button';
import Badge from '../../components/atoms/Badge';
import { SkeletonListItem } from '../../components/atoms/Skeleton';
import BackButton from '../../components/atoms/BackButton';

const PAGE_SIZE = 20;

export default function PatientsListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  const canRegister = user?.role === 'admin' || user?.role === 'receptionist';

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const statusVariant = { active: 'success', on_hold: 'warning', discharged: 'neutral' };

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE };
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await patientService.list(params);
      // Backend may return array or { patients, total } — handle both
      if (Array.isArray(res.data)) {
        setPatients(res.data);
        setTotal(res.data.length);
      } else {
        setPatients(res.data.patients || res.data);
        setTotal(res.data.total || (res.data.patients || res.data).length);
      }
    } catch {
      setPatients([]);
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, page]);

  useEffect(() => { loadPatients(); }, [loadPatients]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <BackButton to="/" className="mb-4" />
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-surface-900">{t('patients.title')}</h1>
        {canRegister && (
          <Button id="btn-register-patient" onClick={() => navigate('/patients/new')}>
            {t('patients.register')}
          </Button>
        )}
      </div>

      {/* Search bar */}
      <div className="relative mb-5">
        <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
        <input
          id="input-patient-search"
          type="text"
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder={t('patients.search_placeholder', 'Search by name or phone…')}
          className="w-full ps-10 pe-10 py-2.5 border border-surface-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 bg-white"
        />
        {search && (
          <button
            onClick={() => { setSearch(''); setPage(1); }}
            className="absolute end-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {loading && (
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          {Array.from({ length: 8 }).map((_, i) => <SkeletonListItem key={i} />)}
        </div>
      )}

      {!loading && patients.length === 0 && (
        <div className="text-center py-16">
          <div className="w-20 h-20 mx-auto mb-6 bg-surface-100 rounded-full flex items-center justify-center">
            <Users className="w-10 h-10 text-surface-400" />
          </div>
          <h3 className="text-lg font-semibold text-surface-900 mb-2">
            {debouncedSearch ? t('patients.noResults', 'No patients match your search') : t('patients.noPatients')}
          </h3>
          {!debouncedSearch && (
            <>
              <p className="text-surface-500 mb-6">{t('patients.noPatientsSub')}</p>
              {canRegister && <Button onClick={() => navigate('/patients/new')}>{t('patients.register')}</Button>}
            </>
          )}
        </div>
      )}

      {!loading && patients.length > 0 && (
        <>
          {/* Mobile card layout (< md) */}
          <div className="md:hidden space-y-3">
            {patients.map(p => (
              <div
                key={p._id}
                onClick={() => navigate(`/patients/${p._id}`)}
                className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-3 cursor-pointer hover:border-primary-200 hover:shadow-sm transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-bold shrink-0 text-sm">
                  {p.name?.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-surface-900 truncate">{p.name}</p>
                    <Badge variant={statusVariant[p.status]} size="sm">{t(`patients.status.${p.status}`)}</Badge>
                  </div>
                  <p className="text-xs text-surface-500 mt-0.5" dir="ltr">{p.phone}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {p.balanceAlert ? (
                      <Badge variant={p.balanceAlert} size="sm">
                        {p.sessionBalance} {p.balanceAlert === 'critical' ? t('patients.balanceCritical') : t('patients.balanceWarning')}
                      </Badge>
                    ) : (
                      <span className="text-xs font-semibold text-surface-600">{p.sessionBalance} {t('patients.sessionBalance')}</span>
                    )}
                    {p.companyId?.name && <span className="text-xs text-surface-400">· {p.companyId.name}</span>}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-surface-300 shrink-0" />
              </div>
            ))}
          </div>

          {/* Desktop table (>= md) */}
          <div className="hidden md:block bg-white rounded-xl border border-surface-200 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-surface-50 border-b border-surface-200">
                <tr>
                  {['fields.name','fields.phone','sessionBalance','statusHeader','fields.company',''].map((k, i) => (
                    <th key={i} className="px-4 py-3 text-start font-semibold text-surface-700">
                      {k ? t(`patients.${k}`) : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {patients.map(p => (
                  <tr
                    key={p._id}
                    onClick={() => navigate(`/patients/${p._id}`)}
                    className="border-b border-surface-100 hover:bg-surface-50 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3 font-medium text-surface-900">{p.name}</td>
                    <td className="px-4 py-3 text-surface-600"><span dir="ltr">{p.phone}</span></td>
                    <td className="px-4 py-3">
                      {p.balanceAlert ? (
                        <div className="flex items-center gap-2">
                          <Badge variant={p.balanceAlert}>
                            {p.balanceAlert === 'critical' ? t('patients.balanceCritical') : t('patients.balanceWarning')}
                          </Badge>
                          <span className="text-xs font-bold text-surface-500">({p.sessionBalance})</span>
                        </div>
                      ) : (
                        <span className="font-semibold text-surface-900">{p.sessionBalance}</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={statusVariant[p.status]}>{t(`patients.status.${p.status}`)}</Badge>
                    </td>
                    <td className="px-4 py-3 text-surface-600">{p.companyId?.name || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs font-bold text-primary-600 uppercase">{t('common.view')}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-surface-500">
                {t('common.page_info', 'Page {{page}} of {{total}}', { page, total: totalPages })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-surface-200 hover:bg-surface-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="p-2 rounded-lg border border-surface-200 hover:bg-surface-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
