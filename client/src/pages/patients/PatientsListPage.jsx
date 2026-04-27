import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { fetchPatients } from '../../store/slices/patientSlice';
import Button from '../../components/atoms/Button';
import Badge from '../../components/atoms/Badge';
import Spinner from '../../components/atoms/Spinner';

export default function PatientsListPage() {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { list: patients, loading } = useSelector(s => s.patients);

  useEffect(() => { dispatch(fetchPatients()); }, [dispatch]);

  const statusVariant = { active: 'success', on_hold: 'warning', discharged: 'neutral' };

  return (
    <div className="p-6 max-w-7xl mx-auto">
      {/* Page header */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-surface-900">{t('patients.title')}</h1>
        <Button id="btn-register-patient" onClick={() => navigate('/patients/new')}>
          {t('patients.register')}
        </Button>
      </div>

      {loading && <div className="flex justify-center py-12"><Spinner /></div>}

      {!loading && patients.length === 0 && (
        <div className="text-center py-16 text-surface-500">
          <p className="text-lg font-semibold mb-2">{t('patients.noPatients')}</p>
          <p className="text-sm mb-6">{t('patients.noPatientsSub')}</p>
          <Button onClick={() => navigate('/patients/new')}>{t('patients.register')}</Button>
        </div>
      )}

      {!loading && patients.length > 0 && (
        <div className="bg-white rounded-xl border border-surface-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-surface-50 border-b border-surface-200">
              <tr>
                {['fields.name','fields.phone','sessionBalance','status','fields.company',''].map((k, i) => (
                  <th key={i} className="px-4 py-3 text-start font-semibold text-surface-700">
                    {k === 'sessionBalance' || k === 'status' ? t(`patients.${k}`) || '' : k ? t(`patients.${k}`) : ''}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {patients.map(p => (
                <tr key={p._id} className="border-b border-surface-100 hover:bg-surface-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-surface-900">{p.name}</td>
                  <td className="px-4 py-3 text-surface-600 dir-ltr text-end">{p.phone}</td>
                  <td className="px-4 py-3">
                    {p.balanceAlert
                      ? <Badge variant={p.balanceAlert}>{p.balanceAlert === 'critical' ? t('patients.balanceCritical') : t('patients.balanceWarning')}</Badge>
                      : <span className="font-semibold text-surface-900">{p.sessionBalance}</span>
                    }
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={statusVariant[p.status]}>{t(`patients.status.${p.status}`)}</Badge>
                  </td>
                  <td className="px-4 py-3 text-surface-600">{p.companyId?.name || '—'}</td>
                  <td className="px-4 py-3">
                    <Button id={`btn-view-${p._id}`} variant="ghost" size="sm" onClick={() => navigate(`/patients/${p._id}`)}>
                      عرض
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
