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

const STATUS_OPTIONS = ['active', 'on_hold', 'discharged'];
const STATUS_VARIANT = { active: 'success', on_hold: 'warning', discharged: 'neutral' };
const SCHEDULE_DAYS = [
  { key: 'Saturday', value: 'Saturday' },
  { key: 'Sunday', value: 'Sunday' },
  { key: 'Monday', value: 'Monday' },
  { key: 'Tuesday', value: 'Tuesday' },
  { key: 'Wednesday', value: 'Wednesday' },
  { key: 'Thursday', value: 'Thursday' },
  { key: 'Friday', value: 'Friday' },
];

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

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Back link */}
      <BackButton to="/patients" className="mb-4" />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Main content */}
        <div className="flex-1 space-y-6">
          {/* Profile card */}
          <div className="bg-white rounded-xl border border-surface-200 p-6">
            <div className="flex justify-between items-start mb-4">
              <h1 className="text-xl font-bold text-surface-900">{patient.name}</h1>
              <Badge variant={STATUS_VARIANT[patient.status]}>{t(`patients.status.${patient.status}`)}</Badge>
            </div>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              {[
                ['fields.phone', patient.phone, true],
                ['fields.address', patient.address],
                ['fields.age', patient.age],
                ['fields.job', patient.job],
                ['fields.referringDoctor', patient.referringDoctor],
              ].map(([key, val, ltr]) => val && (
                <div key={key}>
                  <dt className="text-surface-500 text-xs">{t(`patients.${key}`)}</dt>
                  <dd className="font-medium text-surface-900">
                    {ltr ? <span dir="ltr">{val}</span> : val}
                  </dd>
                </div>
              ))}
            </dl>
            {patient.injuryDescription && (
              <div className="mt-4 pt-4 border-t border-surface-100">
                <p className="text-xs text-surface-500 mb-1">{t('patients.fields.injuryDescription')}</p>
                <p className="text-sm text-surface-800">{patient.injuryDescription}</p>
              </div>
            )}
          </div>

          {/* QR Code */}
          {patient.qrCode && (
            <div className="bg-white rounded-xl border border-surface-200 p-6">
              <h2 className="text-base font-semibold text-surface-800 mb-4 no-print">QR Code</h2>
              <div className="flex flex-col items-center gap-4">
                <img src={patient.qrCode} alt="Patient QR Code" className="w-48 h-48" id="patient-qr-image" />
                {/* Print-only section */}
                <div className="print-only hidden text-center">
                  <p className="font-bold text-lg">{patient.name}</p>
                  <p className="text-sm text-surface-600">{patient.phone}</p>
                  <p className="text-xs mt-2">{t('app.print_brand')}</p>
                </div>
                <Button id="btn-print-qr" variant="outline" size="sm"
                  className="no-print" onClick={() => window.print()}>
                  {t('balance.print')}
                </Button>
              </div>
            </div>
          )}

          {/* Clinical Management Section (Phase 5) */}
          {canManageClinical && (
            <div className="no-print">
              <ClinicalManagement 
                patient={patient} 
                onUpdate={() => dispatch(fetchPatient(id))} 
              />
            </div>
          )}

          {/* Visit History Section */}
          <div className="bg-white rounded-xl border border-surface-200 overflow-hidden no-print">
            <div className="px-5 py-4 border-b border-surface-100 flex items-center justify-between bg-surface-50/50">
              <h2 className="text-base font-bold text-surface-900 flex items-center gap-2">
                <span className="w-2 h-6 bg-primary-500 rounded-full"></span>
                {t('portal.recent_visits', 'Visit History')}
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-start border-collapse">
                <thead>
                  <tr className="bg-surface-50/30 border-b border-surface-100">
                    <th className="px-5 py-3 text-start font-bold text-surface-500 uppercase text-[10px] tracking-wider">{t('dashboard.visit_date', 'Visit Date')}</th>
                    <th className="px-5 py-3 text-start font-bold text-surface-500 uppercase text-[10px] tracking-wider">{t('clinical.session.treatment_program', 'Treatment')}</th>
                    <th className="px-5 py-3 text-end font-bold text-surface-500 uppercase text-[10px] tracking-wider">{t('dashboard.revenue', 'Paid')}</th>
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

        {/* Sidebar */}
        <div className="lg:w-72 space-y-4 no-print">
          {/* Balance card */}
          <div className="bg-white rounded-xl border border-surface-200 p-5">
            <h3 className="text-sm font-semibold text-surface-700 mb-3">{t('balance.title')}</h3>
            <div className="text-center mb-4">
              <span className="text-4xl font-bold text-surface-900">{patient.sessionBalance}</span>
              <p className="text-xs text-surface-500 mt-1">{t('balance.remaining')}</p>
            </div>
            {patient.balanceAlert && (
              <div className="mb-3">
                <Badge variant={patient.balanceAlert} className="w-full justify-center">
                  {patient.balanceAlert === 'critical' ? t('patients.balanceCritical') : t('patients.balanceWarning')}
                </Badge>
              </div>
            )}
            {isAdmin && (
              <Button id="btn-add-sessions" className="w-full" size="sm" onClick={() => setBalanceModal(true)}>
                {t('balance.addSessions')}
              </Button>
            )}
          </div>

{/* Session limits + Schedule */}
      <div className="bg-white rounded-xl border border-surface-200 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-surface-700">{t('patients.sections.schedule')}</h3>

        {/* Weekly Schedule */}
        <div>
          <p className="text-xs text-surface-500 mb-2">{t('patients.fields.weeklySchedule')}</p>
          {editingSchedule ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {SCHEDULE_DAYS.map(day => {
                  const checked = scheduleDraft.includes(day.value);
                  return (
                    <button key={day.value} type="button"
                      onClick={() => setScheduleDraft(prev => checked ? prev.filter(d => d !== day.value) : [...prev, day.value])}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${checked ? 'bg-primary-100 border-primary-500 text-primary-700' : 'bg-white border-surface-200 text-surface-600'}`}>
                      {t(`patients.days.${day.key}`)}
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveSchedule} loading={savingSchedule}>{t('common.save')}</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingSchedule(false)}>{t('common.cancel')}</Button>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <div className="flex flex-wrap gap-1">
                {(patient.weeklySchedule || []).length > 0
                  ? patient.weeklySchedule.map(d => {
                    const dayObj = SCHEDULE_DAYS.find(dd => dd.value === d);
                    return <span key={d} className="text-xs bg-primary-50 text-primary-700 px-2 py-0.5 rounded-full border border-primary-100">{dayObj ? t(`patients.days.${dayObj.key}`) : d}</span>;
                  })
                  : <span className="text-xs text-surface-400 italic">{t('common.none')}</span>
                }
              </div>
              {isAdmin && (
                <button onClick={startEditSchedule} className="text-xs text-primary-600 hover:underline">{t('common.edit')}</button>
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
                ['maxSessionsPerDay', t('patients.fields.maxPerDay')],
                ['maxSessionsPerWeek', t('patients.fields.maxPerWeek')],
                ['maxSessionsPerMonth', t('patients.fields.maxPerMonth')],
              ].map(([field, label]) => (
                <div key={field} className="flex items-center gap-2">
                  <span className="text-xs text-surface-500 w-24 shrink-0">{label}</span>
                  <input type="number" min="1" value={limitsDraft[field]}
                    onChange={e => setLimitsDraft(prev => ({ ...prev, [field]: e.target.value }))}
                    className="flex-1 border border-surface-200 rounded-lg px-2 py-1 text-sm" />
                </div>
              ))}
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSaveLimits} loading={savingLimits}>{t('common.save')}</Button>
                <Button size="sm" variant="ghost" onClick={() => setEditingLimits(false)}>{t('common.cancel')}</Button>
              </div>
            </div>
          ) : (
            <div>
              <dl className="space-y-2 text-sm">
                {[
                  [t('patients.fields.maxPerDay'), patient.maxSessionsPerDay],
                  [t('patients.fields.maxPerWeek'), patient.maxSessionsPerWeek],
                  [t('patients.fields.maxPerMonth'), patient.maxSessionsPerMonth],
                ].map(([label, val]) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-surface-500">{label}</dt>
                    <dd className="font-medium text-surface-900">{val ?? '—'}</dd>
                  </div>
                ))}
              </dl>
              {isAdmin && (
                <button onClick={startEditLimits} className="text-xs text-primary-600 hover:underline mt-2 block">{t('common.edit')}</button>
              )}
            </div>
          )}
        </div>

        {/* Self-Pay Price */}
        {!patient.company && (
          <>
            <div className="border-t border-surface-100" />
            <div>
              <p className="text-xs text-surface-500 mb-1">{t('patients.fields.selfPayPrice')}</p>
              {editingSelfPay ? (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <input type="number" min="0" value={selfPayDraft}
                      onChange={e => setSelfPayDraft(e.target.value)} dir="ltr"
                      className="flex-1 border border-surface-200 rounded-lg px-2 py-1 text-sm" />
                    <span className="text-xs text-surface-500">{t('patients.currency')}</span>
                  </div>
                  <div className="flex gap-2">
                    <Button size="sm" onClick={handleSaveSelfPay} loading={savingSelfPay}>{t('common.save')}</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditingSelfPay(false)}>{t('common.cancel')}</Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-surface-900" dir="ltr">{patient.selfPayPrice != null ? `${patient.selfPayPrice} ${t('patients.currency')}` : '—'}</span>
                  {isAdmin && (
                    <button onClick={startEditSelfPay} className="text-xs text-primary-600 hover:underline">{t('common.edit')}</button>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

          {/* Status change */}
          {isAdmin && (
            <div className="bg-white rounded-xl border border-surface-200 p-5">
              <h3 className="text-sm font-semibold text-surface-700 mb-3">{t('patients.statusHeader')}</h3>
              <select id="select-status" value={patient.status} onChange={handleStatusChange}
                className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm">
                {STATUS_OPTIONS.map(s => <option key={s} value={s}>{t(`patients.status.${s}`)}</option>)}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Add Sessions Modal */}
      <Modal isOpen={balanceModal} onClose={() => setBalanceModal(false)} title={t('balance.addSessions')}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-surface-700 mb-1">{t('balance.amount')}</label>
            <input id="input-balance-amount" type="number" min="1" value={balanceAmount}
              onChange={e => setBalanceAmount(e.target.value)}
              className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2">
            {[['add', t('balance.addMode')], ['reset', t('balance.resetMode')]].map(([val, label]) => (
              <label key={val} className="flex items-center gap-3 cursor-pointer">
                <input type="radio" name="balanceMode" value={val}
                  checked={balanceMode === val} onChange={() => setBalanceMode(val)} />
                <span className="text-sm text-surface-700">{label}</span>
              </label>
            ))}
          </div>
          <div className="flex gap-3 pt-2">
            <Button id="btn-confirm-balance" onClick={handleBalanceSubmit} loading={balanceLoading} className="flex-1">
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
