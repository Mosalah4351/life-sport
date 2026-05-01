import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { fetchPatient, clearCurrent } from '../../store/slices/patientSlice';
import { patientService } from '../../services/patientService';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Modal from '../../components/atoms/Modal';
import Spinner from '../../components/atoms/Spinner';
import ClinicalManagement from '../../components/patients/ClinicalManagement';

const STATUS_OPTIONS = ['active', 'on_hold', 'discharged'];
const STATUS_VARIANT = { active: 'success', on_hold: 'warning', discharged: 'neutral' };

export default function PatientProfilePage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current: patient, loading } = useSelector(s => s.patients);

  const [balanceModal, setBalanceModal] = useState(false);
  const [balanceAmount, setBalanceAmount] = useState('');
  const [balanceMode, setBalanceMode] = useState('add');
  const [balanceLoading, setBalanceLoading] = useState(false);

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

  if (loading || !patient) {
    return <div className="flex justify-center py-20"><Spinner /></div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      {/* Back link */}
      <button onClick={() => navigate('/patients')} className="no-print text-primary-600 text-sm mb-4 hover:underline">
        ← {t('patients.back')}
      </button>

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
                  <p className="text-xs mt-2">Life Sport — لايف سبورت</p>
                </div>
                <Button id="btn-print-qr" variant="outline" size="sm"
                  className="no-print" onClick={() => window.print()}>
                  {t('balance.print')}
                </Button>
              </div>
            </div>
          )}

          {/* Clinical Management Section (Phase 5) */}
          <div className="no-print">
            <ClinicalManagement 
              patient={patient} 
              onUpdate={() => dispatch(fetchPatient(id))} 
            />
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
            <Button id="btn-add-sessions" className="w-full" size="sm" onClick={() => setBalanceModal(true)}>
              {t('balance.addSessions')}
            </Button>
          </div>

          {/* Session limits */}
          <div className="bg-white rounded-xl border border-surface-200 p-5">
            <h3 className="text-sm font-semibold text-surface-700 mb-3">{t('patients.sections.schedule')}</h3>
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
          </div>

          {/* Status change */}
          <div className="bg-white rounded-xl border border-surface-200 p-5">
            <h3 className="text-sm font-semibold text-surface-700 mb-3">{t('patients.statusHeader')}</h3>
            <select id="select-status" value={patient.status} onChange={handleStatusChange}
              className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm">
              {STATUS_OPTIONS.map(s => <option key={s} value={s}>{t(`patients.status.${s}`)}</option>)}
            </select>
          </div>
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
