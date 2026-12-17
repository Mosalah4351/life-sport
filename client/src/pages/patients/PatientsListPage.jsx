import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import {
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  UserCheck,
  UserX,
  Activity,
  Plus,
  Download,
} from 'lucide-react';
import { patientService } from '../../services/patientService';
import Button from '../../components/atoms/Button';
import Badge from '../../components/atoms/Badge';
import Spinner from '../../components/atoms/Spinner';
import BackButton from '../../components/atoms/BackButton';

const PAGE_SIZE = 20;

const STATUS_VARIANT = {
  active: 'success',
  on_hold: 'warning',
  discharged: 'neutral',
};

const STATUS_LABEL_MAP = {
  active: 'Active',
  on_hold: 'Suspended',
  discharged: 'Inactive',
};

const FILTER_TABS = ['All', 'Active', 'Inactive', 'Suspended'];

const FILTER_TO_STATUS = {
  All: null,
  Active: 'active',
  Inactive: 'discharged',
  Suspended: 'on_hold',
};

function formatPatientId(createdAt) {
  const year = createdAt ? new Date(createdAt).getFullYear() : '2024';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `PT-${year}-${String(rand).padStart(4, '0')}`;
}

function getInitial(name) {
  return name?.charAt(0)?.toUpperCase() || '?';
}

function StatCard({ icon: Icon, color, bgColor, label, value, trend }) {
  return (
    <div className="bg-white rounded-xl border border-surface-200 p-4 flex items-center gap-3">
      <div
        className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${bgColor}`}
      >
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold text-surface-900">{value}</span>
          {trend && (
            <span className="text-xs font-semibold text-emerald-600">{trend}</span>
          )}
        </div>
        <p className="text-xs text-surface-500 truncate">{label}</p>
      </div>
    </div>
  );
}

export default function PatientsListPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);
  const canRegister = user?.role === 'admin' || user?.role === 'receptionist';

  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [activeFilter, setActiveFilter] = useState('All');

  const debouncedSet = useCallback((val) => {
    const timer = setTimeout(() => {
      setDebouncedSearch(val);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const cleanup = debouncedSet(search);
    return cleanup;
  }, [search, debouncedSet]);

  const loadPatients = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit: PAGE_SIZE };
      if (debouncedSearch) params.search = debouncedSearch;
      const statusFilter = FILTER_TO_STATUS[activeFilter];
      if (statusFilter) params.status = statusFilter;
      const res = await patientService.list(params);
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
  }, [debouncedSearch, page, activeFilter]);

  useEffect(() => {
    loadPatients();
  }, [loadPatients]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const activeCount = patients.filter((p) => p.status === 'active').length;
  const suspendedCount = patients.filter((p) => p.status === 'on_hold').length;
  const avgSessions =
    patients.length > 0
      ? Math.round(
          patients.reduce((sum, p) => sum + (p.sessionBalance || 0), 0) /
            patients.length
        )
      : 0;

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <BackButton to="/" className="mb-4" />

      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-surface-900">
            {t('patients.title', 'Patients')}
          </h1>
          <p className="text-sm text-surface-500 mt-0.5">
            {total} {t('patients.totalPatients', 'total patients')}
          </p>
        </div>
        {canRegister && (
          <Button
            id="btn-register-patient"
            onClick={() => navigate('/patients/new')}
            className="bg-teal-700 hover:bg-teal-800 text-white shrink-0"
          >
            <Plus className="w-4 h-4" />
            {t('patients.register', '+ New Patient')}
          </Button>
        )}
      </div>

      {/* ── Stats Row ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard
          icon={Users}
          color="text-teal-600"
           bgColor="bg-teal-50"
          label={t('stats.totalPatients', 'Total Patients')}
          value={total}
          trend={total > 0 ? `+${Math.min(total, 12)}` : null}
        />
        <StatCard
          icon={UserCheck}
          color="text-emerald-600"
          bgColor="bg-emerald-50"
          label={t('stats.active', 'Active')}
          value={activeCount}
          trend={activeCount > 0 ? `+${Math.min(activeCount, 8)}` : null}
        />
        <StatCard
          icon={UserX}
          color="text-rose-500"
          bgColor="bg-rose-50"
          label={t('stats.suspended', 'Suspended')}
          value={suspendedCount}
        />
        <StatCard
          icon={Activity}
          color="text-amber-500"
          bgColor="bg-amber-50"
          label={t('stats.avgSessions', 'Avg Sessions')}
          value={avgSessions}
        />
      </div>

      {/* ── Search + Filters ── */}
      <div className="flex flex-col gap-3 mb-5">
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Search */}
          <div className="relative flex-1">
            <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-surface-400 pointer-events-none" />
            <input
              id="input-patient-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t(
                'patients.search_placeholder',
                'Search by name or phone…'
              )}
              className="w-full ps-10 pe-10 py-2.5 border border-surface-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 bg-white"
            />
            {search && (
              <button
                onClick={() => {
                  setSearch('');
                  setPage(1);
                }}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Export */}
          <button className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 border border-surface-300 rounded-xl text-sm font-medium text-surface-700 hover:bg-surface-50 transition-colors shrink-0">
            <Download className="w-4 h-4" />
            {t('common.export', 'Export')}
          </button>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setActiveFilter(tab);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
                activeFilter === tab
                  ? 'bg-teal-50 text-teal-700 border border-teal-200'
                  : 'text-surface-600 hover:bg-surface-100 border border-transparent'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* ── Loading ── */}
      {loading && (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      )}

      {/* ── Empty State ── */}
      {!loading && patients.length === 0 && (
        <div className="text-center py-16 text-surface-500">
          <p className="text-lg font-semibold mb-2">
            {debouncedSearch || activeFilter !== 'All'
              ? t('patients.noResults', 'No patients match your search')
              : t('patients.noPatients', 'No patients yet')}
          </p>
          {!debouncedSearch && activeFilter === 'All' && (
            <>
              <p className="text-sm mb-6">
                {t(
                  'patients.noPatientsSub',
                  'Register your first patient to get started'
                )}
              </p>
              {canRegister && (
                <Button
                  onClick={() => navigate('/patients/new')}
                  className="bg-teal-600 hover:bg-teal-700 text-white"
                >
                  <Plus className="w-4 h-4" />
                  {t('patients.register', '+ New Patient')}
                </Button>
              )}
            </>
          )}
        </div>
      )}

      {/* ── Patient List ── */}
      {!loading && patients.length > 0 && (
        <>
          {/* Mobile Card Layout */}
          <div className="md:hidden space-y-3">
            {patients.map((p) => (
              <div
                key={p._id}
                onClick={() => navigate(`/dashboard/patients/${p._id}`)}
                className="bg-white rounded-xl border border-surface-200 p-4 cursor-pointer hover:border-teal-300 hover:shadow-sm transition-all"
              >
                <div className="flex items-start gap-3">
                  {/* Avatar */}
                  <div className="w-11 h-11 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold shrink-0 text-sm">
                    {getInitial(p.name)}
                  </div>

                  <div className="flex-1 min-w-0">
                    {/* Name + Status */}
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-semibold text-surface-900 truncate">
                         {p.name}
                       </h2>
                      <Badge
                        variant={STATUS_VARIANT[p.status]}
                        size="sm"
                      >
                        {STATUS_LABEL_MAP[p.status] || p.status}
                      </Badge>
                    </div>

                    {/* Phone */}
                    <p className="text-xs text-surface-500 mt-0.5" dir="ltr">
                      {p.phone}
                    </p>

                    {/* Meta row */}
                    <div className="flex items-center flex-wrap gap-x-4 gap-y-1 mt-2 text-xs text-surface-600">
                      <span>
                        <span className="text-surface-400">ID:{' '}</span>
                        {formatPatientId(p.createdAt)}
                      </span>
                      {p.age != null && (
                        <span>
                          <span className="text-surface-400">Age:{' '}</span>
                          {p.age}
                        </span>
                      )}
                      <span>
                        <span className="text-surface-400">Sessions:{' '}</span>
                        <span className="font-semibold text-surface-800">
                          {p.sessionBalance || 0}
                        </span>
                      </span>
                    </div>

                    {/* Diagnosis / Company */}
                    <div className="flex items-center flex-wrap gap-x-3 gap-y-1 mt-1.5 text-xs">
                      {(p.injuryDescription || p.companyId?.name) && (
                        <span className="text-surface-500 truncate">
                          {p.injuryDescription || p.companyId?.name}
                        </span>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-surface-300 shrink-0 mt-1" />
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block bg-white rounded-xl border border-surface-200 overflow-hidden p-1">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-surface-200">
                  <tr>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700 min-w-[220px]">
                      {t('fields.patient', 'Patient')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.id', 'ID')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.age', 'Age')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.diagnosis', 'Diagnosis')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.therapist', 'Therapist')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.sessions', 'Sessions')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('fields.plan', 'Plan')}
                    </th>
                    <th className="px-4 py-3 text-start font-semibold text-surface-700">
                      {t('patients.statusHeader', 'Status')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {patients.map((p) => (
                    <tr
                      key={p._id}
                      onClick={() => navigate(`/dashboard/patients/${p._id}`)}
                      className="border-b border-surface-100 hover:bg-surface-50/60 transition-colors cursor-pointer"
                    >
                      {/* Patient (avatar + name + phone) */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-teal-50 text-teal-700 flex items-center justify-center font-bold text-xs shrink-0">
                            {getInitial(p.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-surface-900 truncate">
                              {p.name}
                            </p>
                            <p
                              className="text-xs text-surface-500 truncate"
                              dir="ltr"
                            >
                              {p.phone}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* ID */}
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-surface-600 bg-surface-50 px-2 py-0.5 rounded">
                          {formatPatientId(p.createdAt)}
                        </span>
                      </td>

                      {/* Age */}
                      <td className="px-4 py-3 text-surface-700">
                        {p.age != null ? p.age : '—'}
                      </td>

                      {/* Diagnosis */}
                      <td className="px-4 py-3">
                        <span className="text-surface-600 truncate max-w-[150px] block">
                          {p.injuryDescription || '—'}
                        </span>
                      </td>

                      {/* Therapist */}
                      <td className="px-4 py-3">
                        <span className="text-surface-600">
                          {p.referringDoctor || '—'}
                        </span>
                      </td>

                      {/* Sessions */}
                      <td className="px-4 py-3">
                        {p.balanceAlert ? (
                          <div className="flex items-center gap-1.5">
                            <Badge variant={p.balanceAlert} size="sm">
                              {p.sessionBalance || 0}
                            </Badge>
                          </div>
                        ) : (
                          <span className="font-semibold text-surface-900">
                            {p.sessionBalance || 0}
                          </span>
                        )}
                      </td>

                      {/* Plan (decorative) */}
                      <td className="px-4 py-3">
                        <Badge variant="info" size="sm">
                          Standard
                        </Badge>
                      </td>

                      {/* Status */}
                      <td className="px-4 py-3">
                        <Badge
                          variant={STATUS_VARIANT[p.status]}
                          size="sm"
                        >
                          {STATUS_LABEL_MAP[p.status] || p.status}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-4">
              <p className="text-sm text-surface-500">
                {t('common.page_info', 'Page {{page}} of {{total}}', {
                  page,
                  total: totalPages,
                })}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="p-2 rounded-lg border border-surface-200 hover:bg-surface-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={() =>
                    setPage((p) => Math.min(totalPages, p + 1))
                  }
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
