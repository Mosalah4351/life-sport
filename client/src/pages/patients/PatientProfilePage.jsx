import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { fetchPatient, clearCurrent } from '../../store/slices/patientSlice';
import { patientService } from '../../services/patientService';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Modal from '../../components/atoms/Modal';
import Spinner from '../../components/atoms/Spinner';
import BackButton from '../../components/atoms/BackButton';
import ClinicalManagement from '../../components/patients/ClinicalManagement';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Plus,
  Calendar,
  Clock,
  Users,
  DollarSign,
  TrendingUp,
  BarChart3,
  Edit3,
  Check,
  X,
  CreditCard,
  FileText,
  Activity,
  User,
} from 'lucide-react';

const STATUS_OPTIONS = ['active', 'on_hold', 'discharged'];
const STATUS_VARIANT = { active: 'success', on_hold: 'warning', discharged: 'neutral' };
const STATUS_LABEL_CLASS = {
  active: 'bg-green-100 text-green-700 border-green-200',
  on_hold: 'bg-amber-100 text-amber-700 border-amber-200',
  discharged: 'bg-surface-100 text-surface-600 border-surface-200',
};
const SCHEDULE_DAYS = [
  { key: 'Saturday', value: 'Saturday' },
  { key: 'Sunday', value: 'Sunday' },
  { key: 'Monday', value: 'Monday' },
  { key: 'Tuesday', value: 'Tuesday' },
  { key: 'Wednesday', value: 'Wednesday' },
  { key: 'Thursday', value: 'Thursday' },
  { key: 'Friday', value: 'Friday' },
];

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map(w => w[0])
    .join('')
    .toUpperCase();
}

function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-surface-50 border border-surface-100">
      <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <p className="text-xs text-surface-500 truncate">{label}</p>
        <p className="text-sm font-bold text-surface-900 truncate">{value}</p>
        {sub && <p className="text-[10px] text-surface-400 truncate">{sub}</p>}
      </div>
    </div>
  );
}

export default function PatientProfilePage() {
  const { t, i18n } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: patient, loading } = useSelector(s => s.patients);
  const { user } = useSelector(s => s.auth);
  const isAdmin = user?.role === 'admin' || user?.role === 'receptionist';
  const canManageClinical = user?.role === 'admin' || user?.role === 'physio';

  const [balanceModal, setBalanceModal] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMode, setBalanceMode] = useState('add');
  const [balanceLoading, setBalanceLoading] = useState(false);

  const [editingSchedule, setEditingSchedule] = useState(false);
  const [scheduleDraft, setScheduleDraft] = useState([]);
  const [limitsDraft, setLimitsDraft] = useState({});
  const [selfPayDraft, setSelfPayDraft] = useState('');
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [editingLimits, setEditingLimits] = useState(false);
  const [savingLimits, setSavingLimits] = useState(false);
  const [editingSelfPay, setEditingSelfPay] = useState(false);
  const [savingSelfPay, setSavingSelfPay] = useState(false);

  useEffect(() => {
    dispatch(fetchPatient(id));
    return () => dispatch(clearCurrent());
  }, [id, dispatch]);

  const handleBalanceSubmit = async () => {
    const amount = parseInt(balanceAmount, 10);
    if (!amount || amount < 0) return;
    setBalanceLoading(true);
    try {
      await patientService.updateBalance(id, amount, balanceMode);
      dispatch(fetchPatient(id));
      setBalanceModal(false);
      setBalanceAmount('');
    } finally {
      setBalanceLoading(false);
    }
  };

  const handleStatusChange = async (e) => {
    await patientService.updateStatus(id, e.target.value);
    dispatch(fetchPatient(id));
  };

  const startEditSchedule = useCallback(() => {
    setScheduleDraft(patient?.weeklySchedule || []);
    setEditingSchedule(true);
  }, [patient?.weeklySchedule]);

  const handleSaveSchedule = async () => {
    setSavingSchedule(true);
    try {
      await patientService.update(id, { weeklySchedule: scheduleDraft });
      dispatch(fetchPatient(id));
      setEditingSchedule(false);
    } finally {
      setSavingSchedule(false);
    }
  };

  const startEditLimits = useCallback(() => {
    setLimitsDraft({
      maxSessionsPerDay: patient?.maxSessionsPerDay ?? '',
      maxSessionsPerWeek: patient?.maxSessionsPerWeek ?? '',
      maxSessionsPerMonth: patient?.maxSessionsPerMonth ?? '',
    });
    setEditingLimits(true);
  }, [patient?.maxSessionsPerDay, patient?.maxSessionsPerWeek, patient?.maxSessionsPerMonth]);

  const handleSaveLimits = async () => {
    setSavingLimits(true);
    try {
      const payload = {};
      if (limitsDraft.maxSessionsPerDay !== '') payload.maxSessionsPerDay = Number(limitsDraft.maxSessionsPerDay);
      if (limitsDraft.maxSessionsPerWeek !== '') payload.maxSessionsPerWeek = Number(limitsDraft.maxSessionsPerWeek);
      if (limitsDraft.maxSessionsPerMonth !== '') payload.maxSessionsPerMonth = Number(limitsDraft.maxSessionsPerMonth);
      await patientService.update(id, payload);
      dispatch(fetchPatient(id));
      setEditingLimits(false);
    } finally {
      setSavingLimits(false);
    }
  };

  const startEditSelfPay = useCallback(() => {
    setSelfPayDraft(patient?.selfPayPrice ?? '');
    setEditingSelfPay(true);
  }, [patient?.selfPayPrice]);

  const handleSaveSelfPay = async () => {
    setSavingSelfPay(true);
    try {
      await patientService.update(id, { selfPayPrice: selfPayDraft === '' ? null : Number(selfPayDraft) });
      dispatch(fetchPatient(id));
      setEditingSelfPay(false);
    } finally {
      setSavingSelfPay(false);
    }
  };

  if (loading || !patient) {
    return <div className="flex justify-center py-20"><Spinner /></div>;
  }

  const usedSessions = patient.totalSessionsUsed ?? 0;
  const totalSessions = patient.totalSessions ?? (usedSessions + (patient.sessionBalance ?? 0));
  const progressPercent = totalSessions > 0 ? Math.min((usedSessions / totalSessions) * 100, 100) : 0;

  const totalVisits = patient.attendanceHistory?.length ?? 0;
  const now = new Date();
  const thisMonthVisits = patient.attendanceHistory?.filter(v => {
    const d = new Date(v.timestamp);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length ?? 0;
  const totalSpent = patient.attendanceHistory?.reduce((sum, v) => sum + (v.revenue ?? 0), 0) ?? 0;
  const avgVisit = totalVisits > 0 ? Math.round(totalSpent / totalVisits) : 0;

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto">
      <BackButton to="/patients" className="mb-4" />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* ===== MAIN COLUMN ===== */}
        <div className="flex-1 min-w-0 space-y-6">

          {/* Profile Header Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6 md:p-8 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-primary-50/60 via-white to-primary-50/30 pointer-events-none" />
            <div className="relative flex flex-col items-center text-center">
              {/* Navigation arrows */}
              <div className="absolute left-0 top-1/2 -translate-y-1/2 hidden md:flex items-center">
                <button className="w-9 h-9 rounded-full bg-white border border-surface-200 shadow-sm flex items-center justify-center text-surface-400 hover:text-primary-600 hover:border-primary-300 transition-colors">
                  <ChevronLeft size={18} />
                </button>
              </div>
              <div className="absolute right-0 top-1/2 -translate-y-1/2 hidden md:flex items-center">
                <button className="w-9 h-9 rounded-full bg-white border border-surface-200 shadow-sm flex items-center justify-center text-surface-400 hover:text-primary-600 hover:border-primary-300 transition-colors">
                  <ChevronRight size={18} />
                </button>
              </div>

              {/* Avatar */}
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center shadow-lg shadow-primary-200 mb-4">
                <span className="text-3xl md:text-4xl font-bold text-white tracking-wide">
                  {getInitials(patient.name)}
                </span>
              </div>
              <h1 className="text-xl md:text-2xl font-bold text-surface-900 mb-1">{patient.name}</h1>
              <p className="text-sm text-surface-500 font-mono">#{patient.patientId || patient._id?.slice(-6).toUpperCase()}</p>
            </div>
          </div>

          {/* Patient Information Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-6">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                <User size={16} />
              </div>
              <h2 className="text-base font-bold text-surface-900">{t('patients.sections.info', 'Patient Information')}</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.fullName', 'Full Name')}</p>
                <p className="text-sm font-semibold text-surface-900">{patient.name}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.phone', 'Phone')}</p>
                <p className="text-sm font-semibold text-surface-900" dir="ltr">{patient.phone}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.age', 'Age')}</p>
                <p className="text-sm font-semibold text-surface-900">{patient.age ?? '—'}</p>
              </div>
              <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.status', 'Status')}</p>
                <Badge variant={STATUS_VARIANT[patient.status]} size="md">
                  {t(`patients.status.${patient.status}`)}
                </Badge>
              </div>
              {patient.address && (
                <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                  <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.address', 'Address')}</p>
                  <p className="text-sm font-semibold text-surface-900">{patient.address}</p>
                </div>
              )}
              {patient.job && (
                <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                  <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.job', 'Job')}</p>
                  <p className="text-sm font-semibold text-surface-900">{patient.job}</p>
                </div>
              )}
              {patient.referringDoctor && (
                <div className="p-3 rounded-xl bg-surface-50 border border-surface-100">
                  <p className="text-xs text-surface-500 mb-0.5">{t('patients.fields.referringDoctor', 'Referring Doctor')}</p>
                  <p className="text-sm font-semibold text-surface-900">{patient.referringDoctor}</p>
                </div>
              )}
            </div>
            {patient.injuryDescription && (
              <div className="mt-4 p-3 rounded-xl bg-amber-50 border border-amber-100">
                <p className="text-xs font-semibold text-amber-700 mb-1">{t('patients.fields.injuryDescription', 'Injury Description')}</p>
                <p className="text-sm text-surface-800">{patient.injuryDescription}</p>
              </div>
            )}
          </div>

          {/* QR Code Card */}
          {patient.qrCode && (
            <div className="bg-white rounded-2xl border border-surface-200 p-6 no-print">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-bold text-surface-900">QR Code</h2>
                <Button
                  id="btn-print-qr"
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="gap-1.5"
                >
                  <Printer size={14} />
                  {t('balance.print', 'Print')}
                </Button>
              </div>
              <div className="flex flex-col items-center gap-4">
                <div className="p-4 bg-white rounded-2xl border-2 border-surface-100 shadow-sm">
                  <img
                    src={patient.qrCode}
                    alt="Patient QR Code"
                    className="w-44 h-44 md:w-52 md:h-52"
                    id="patient-qr-image"
                  />
                </div>
                <div className="print-only hidden text-center">
                  <p className="font-bold text-lg">{patient.name}</p>
                  <p className="text-sm text-surface-600">{patient.phone}</p>
                  <p className="text-xs mt-2">{t('app.print_brand')}</p>
                </div>
              </div>
            </div>
          )}

          {/* Clinical Management Section */}
          {canManageClinical && (
            <div className="no-print">
              <ClinicalManagement
                patient={patient}
                onUpdate={() => dispatch(fetchPatient(id))}
              />
            </div>
          )}

          {/* Visit History Table */}
          <div className="bg-white rounded-2xl border border-surface-200 overflow-hidden no-print">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center gap-2 bg-surface-50/50">
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                <Clock size={16} />
              </div>
              <h2 className="text-base font-bold text-surface-900">
                {t('portal.recent_visits', 'Visit History')}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="bg-surface-50/30 border-b border-surface-100">
                    <th className="px-5 py-3 text-start font-bold text-surface-500 uppercase text-[10px] tracking-wider">
                      {t('dashboard.visit_date', 'Visit Date')}
                    </th>
                    <th className="px-5 py-3 text-start font-bold text-surface-500 uppercase text-[10px] tracking-wider">
                      {t('clinical.session.treatment_program', 'Treatment')}
                    </th>
                    <th className="px-5 py-3 text-end font-bold text-surface-500 uppercase text-[10px] tracking-wider">
                      {t('dashboard.revenue', 'Paid')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-100">
                  {patient.attendanceHistory?.length > 0 ? (
                    patient.attendanceHistory.map((visit) => (
                      <tr key={visit._id} className="hover:bg-surface-50/30 transition-colors">
                        <td className="px-5 py-3">
                          <p className="font-bold text-surface-900">
                            {new Date(visit.timestamp).toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })}
                          </p>
                          <p className="text-[10px] text-surface-400 uppercase font-medium">
                            {new Date(visit.timestamp).toLocaleTimeString(i18n.language, { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1">
                            {visit.modalities?.length > 0 ? visit.modalities.map((m, idx) => (
                              <span key={idx} className="text-[10px] bg-primary-50 text-primary-700 px-1.5 py-0.5 rounded border border-primary-100">
                                {m}
                              </span>
                            )) : (
                              <span className="text-xs text-surface-400 italic">{t('common.none')}</span>
                            )}
                          </div>
                        </td>
                        <td className="px-5 py-3 text-end">
                          <span className="font-bold text-emerald-600">+{visit.revenue?.toLocaleString()} EGP</span>
                          <p className="text-[10px] text-surface-400 uppercase font-bold tracking-tighter">
                            {visit.method === 'qr' ? t('checkins.method_qr') : t('checkins.method_manual')}
                          </p>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="3" className="px-5 py-10 text-center text-surface-400 italic">
                        {t('portal.no_visits', 'No visits recorded yet')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ===== SIDEBAR ===== */}
        <div className="lg:w-80 xl:w-96 space-y-4 no-print shrink-0">

          {/* Session Balance Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                <Activity size={16} />
              </div>
              <h3 className="text-sm font-bold text-surface-900">{t('balance.title', 'Session Balance')}</h3>
            </div>

            <div className="text-center mb-4">
              <span className="text-5xl font-extrabold text-primary-600 leading-none">{patient.sessionBalance}</span>
              <p className="text-sm text-surface-500 mt-2">{t('balance.remaining', 'sessions remaining')}</p>
            </div>

            {/* Progress bar */}
            <div className="mb-4">
              <div className="flex justify-between text-xs text-surface-500 mb-1.5">
                <span>{usedSessions} used</span>
                <span>{totalSessions} total</span>
              </div>
              <div className="w-full h-2.5 bg-surface-100 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-primary-400 to-primary-600 transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            {patient.balanceAlert && (
              <div className="mb-3">
                <Badge variant={patient.balanceAlert} className="w-full justify-center py-1">
                  {patient.balanceAlert === 'critical' ? t('patients.balanceCritical') : t('patients.balanceWarning')}
                </Badge>
              </div>
            )}

            {isAdmin && (
              <Button
                id="btn-add-sessions"
                className="w-full gap-1.5"
                size="md"
                onClick={() => setBalanceModal(true)}
              >
                <Plus size={16} />
                {t('balance.addSessions', 'Add Sessions')}
              </Button>
            )}
          </div>

          {/* Schedule & Limits Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-5 space-y-4">
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <h3 className="text-sm font-bold text-surface-900">{t('patients.sections.schedule', 'Schedule & Limits')}</h3>
            </div>

            {/* Weekly Schedule */}
            <div>
              <p className="text-xs text-surface-500 mb-2 font-medium">{t('patients.fields.weeklySchedule', 'Weekly Schedule')}</p>
              {editingSchedule ? (
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-1.5">
                    {SCHEDULE_DAYS.map(day => {
                      const checked = scheduleDraft.includes(day.value);
                      return (
                        <button
                          key={day.value}
                          type="button"
                          onClick={() => setScheduleDraft(prev => checked ? prev.filter(d => d !== day.value) : [...prev, day.value])}
                          className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors ${checked ? 'bg-primary-500 border-primary-500 text-white shadow-sm' : 'bg-white border-surface-200 text-surface-500 hover:border-surface-300'}`}
                        >
                          {t(`patients.days.${day.key}`)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveSchedule} loading={savingSchedule} className="gap-1">
                      <Check size={14} />
                      {t('common.save')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingSchedule(false)} className="gap-1">
                      <X size={14} />
                      {t('common.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1">
                    {(patient.weeklySchedule || []).length > 0
                      ? patient.weeklySchedule.map(d => {
                        const dayObj = SCHEDULE_DAYS.find(dd => dd.value === d);
                        return (
                          <span key={d} className="text-[10px] font-semibold bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full border border-primary-100">
                            {dayObj ? t(`patients.days.${dayObj.key}`) : d}
                          </span>
                        );
                      })
                      : <span className="text-xs text-surface-400 italic">{t('common.none')}</span>
                    }
                  </div>
                  {isAdmin && (
                    <button onClick={startEditSchedule} className="shrink-0 text-primary-600 hover:text-primary-700 transition-colors">
                      <Edit3 size={14} />
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="border-t border-surface-100" />

            {/* Session Limits */}
            <div>
              {editingLimits ? (
                <div className="space-y-2">
                  {[
                    ['maxSessionsPerDay', t('patients.fields.maxPerDay', 'Max/Day')],
                    ['maxSessionsPerWeek', t('patients.fields.maxPerWeek', 'Max/Week')],
                    ['maxSessionsPerMonth', t('patients.fields.maxPerMonth', 'Max/Month')],
                  ].map(([field, label]) => (
                    <div key={field} className="flex items-center gap-2">
                      <span className="text-xs text-surface-500 w-20 shrink-0">{label}</span>
                      <input
                        type="number"
                        min="1"
                        value={limitsDraft[field]}
                        onChange={e => setLimitsDraft(prev => ({ ...prev, [field]: e.target.value }))}
                        className="flex-1 border border-surface-200 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                      />
                    </div>
                  ))}
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveLimits} loading={savingLimits} className="gap-1">
                      <Check size={14} />
                      {t('common.save')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingLimits(false)} className="gap-1">
                      <X size={14} />
                      {t('common.cancel')}
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <dl className="space-y-2 text-sm">
                    {[
                      [t('patients.fields.maxPerDay', 'Max/Day'), patient.maxSessionsPerDay],
                      [t('patients.fields.maxPerWeek', 'Max/Week'), patient.maxSessionsPerWeek],
                      [t('patients.fields.maxPerMonth', 'Max/Month'), patient.maxSessionsPerMonth],
                    ].map(([label, val]) => (
                      <div key={label} className="flex justify-between items-center">
                        <dt className="text-surface-500 text-xs">{label}</dt>
                        <dd className="font-bold text-surface-900">{val ?? '—'}</dd>
                      </div>
                    ))}
                  </dl>
                  {isAdmin && (
                    <button onClick={startEditLimits} className="text-xs text-primary-600 hover:text-primary-700 mt-2 flex items-center gap-1 transition-colors">
                      <Edit3 size={12} />
                      {t('common.edit')}
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Self-Pay Price */}
            {!patient.company && (
              <>
                <div className="border-t border-surface-100" />
                <div>
                  <p className="text-xs text-surface-500 mb-1 font-medium">{t('patients.fields.selfPayPrice', 'Session Price')}</p>
                  {editingSelfPay ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="0"
                          value={selfPayDraft}
                          onChange={e => setSelfPayDraft(e.target.value)}
                          dir="ltr"
                          className="flex-1 border border-surface-200 rounded-lg px-2.5 py-1.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                          placeholder="0"
                        />
                        <span className="text-xs font-semibold text-surface-500">EGP</span>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" onClick={handleSaveSelfPay} loading={savingSelfPay} className="gap-1">
                          <Check size={14} />
                          {t('common.save')}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditingSelfPay(false)} className="gap-1">
                          <X size={14} />
                          {t('common.cancel')}
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-surface-900 text-sm" dir="ltr">
                        {patient.selfPayPrice != null ? `${patient.selfPayPrice.toLocaleString()} EGP` : '—'}
                      </span>
                      {isAdmin && (
                        <button onClick={startEditSelfPay} className="text-primary-600 hover:text-primary-700 transition-colors">
                          <Edit3 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Patient Status Card */}
          {isAdmin && (
            <div className="bg-white rounded-2xl border border-surface-200 p-5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                  <FileText size={16} />
                </div>
                <h3 className="text-sm font-bold text-surface-900">{t('patients.statusHeader', 'Patient Status')}</h3>
              </div>
              <select
                id="select-status"
                value={patient.status}
                onChange={handleStatusChange}
                className="w-full border border-surface-200 rounded-xl px-3 py-2.5 text-sm bg-surface-50 focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none transition-colors"
              >
                {STATUS_OPTIONS.map(s => (
                  <option key={s} value={s}>{t(`patients.status.${s}`)}</option>
                ))}
              </select>
            </div>
          )}

          {/* Quick Stats Card */}
          <div className="bg-white rounded-2xl border border-surface-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center">
                <BarChart3 size={16} />
              </div>
              <h3 className="text-sm font-bold text-surface-900">{t('patients.sections.quickStats', 'Quick Stats')}</h3>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <StatCard
                icon={Users}
                label={t('patients.stats.totalVisits', 'Total Visits')}
                value={totalVisits}
              />
              <StatCard
                icon={TrendingUp}
                label={t('patients.stats.thisMonth', 'This Month')}
                value={thisMonthVisits}
              />
              <StatCard
                icon={DollarSign}
                label={t('patients.stats.totalSpent', 'Total Spent')}
                value={`${totalSpent.toLocaleString()} EGP`}
              />
              <StatCard
                icon={CreditCard}
                label={t('patients.stats.avgVisit', 'Avg/Visit')}
                value={`${avgVisit.toLocaleString()} EGP`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Add Sessions Modal */}
      <Modal isOpen={balanceModal} onClose={() => setBalanceModal(false)} title={t('balance.addSessions')}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1">{t('balance.amount')}</label>
            <input
              id="input-balance-amount"
              type="number"
              min="1"
              value={balanceAmount}
              onChange={e => setBalanceAmount(e.target.value)}
              className="w-full border border-surface-200 rounded-xl px-3 py-2.5 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <div className="space-y-2">
            {[['add', t('balance.addMode')], ['reset', t('balance.resetMode')]].map(([val, label]) => (
              <label key={val} className="flex items-center gap-3 cursor-pointer p-2 rounded-lg hover:bg-surface-50 transition-colors">
                <input
                  type="radio"
                  name="balanceMode"
                  value={val}
                  checked={balanceMode === val}
                  onChange={() => setBalanceMode(val)}
                  className="text-primary-600 focus:ring-primary-500"
                />
                <span className="text-sm text-surface-700">{label}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <Button
              id="btn-confirm-balance"
              onClick={handleBalanceSubmit}
              loading={balanceLoading}
              className="flex-1"
            >
              {t('balance.confirm')}
            </Button>
            <Button variant="ghost" onClick={() => setBalanceModal(false)} className="flex-1">
              {t('balance.cancel')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
