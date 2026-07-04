import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useForm, Controller } from 'react-hook-form';
import Input from '../../components/atoms/Input';
import Button from '../../components/atoms/Button';
import BackButton from '../../components/atoms/BackButton';
import { patientService } from '../../services/patientService';
import { companyService } from '../../services/companyService';

const DAYS = ['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];

export default function PatientRegistrationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { control, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm();

  const [companies, setCompanies] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [loadingContracts, setLoadingContracts] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const selectedCompany = watch('companyId');

  // Load companies on mount
  useEffect(() => {
    companyService.list().then(r => setCompanies(r.data)).catch(() => {});
  }, []);

  // Cascade: load contracts when company changes
  useEffect(() => {
    setValue('contractId', '');
    setContracts([]);
    if (selectedCompany) {
      setLoadingContracts(true);
      companyService.listContracts(selectedCompany)
        .then(r => setContracts(r.data))
        .finally(() => setLoadingContracts(false));
    }
  }, [selectedCompany, setValue]);

  const onSubmit = async (data, force = false) => {
    setSubmitError('');
    try {
      const payload = { ...data, forceCreate: force };
      const res = force
        ? await patientService.createForce(payload)
        : await patientService.create(payload);
      navigate(`/dashboard/patients/${res.data._id}`);
    } catch (err) {
      if (err.response?.data?.error === 'duplicate_phone' && !force) {
        setDuplicateWarning(true);
      } else {
        setSubmitError(err.response?.data?.error || 'Registration failed');
      }
    }
  };

  const SectionTitle = ({ label }) => (
    <h2 className="text-base font-semibold text-surface-800 border-b border-surface-200 pb-3 mb-4">{label}</h2>
  );

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <BackButton to="/patients" className="mb-4" />
      <h1 className="text-xl font-bold text-surface-900 mb-6">{t('patients.register')}</h1>

      <form onSubmit={handleSubmit(d => onSubmit(d))} className="bg-white rounded-xl border border-surface-200 p-6 space-y-6">

        {/* Section 1: Profile */}
        <div>
          <SectionTitle label={t('patients.sections.profile')} />
          <div className="space-y-4">
            <Controller name="name" control={control} rules={{ required: true }}
              render={({ field }) => <Input {...field} id="input-name" label={t('patients.fields.name')} error={errors.name ? t('patients.errors.required') : ''} />} />
            <Controller name="phone" control={control} rules={{ required: true, pattern: /^(010|011|012|015)\d{8}$/ }}
              render={({ field }) => <Input {...field} id="input-phone" label={t('patients.fields.phone')} dir="ltr" error={errors.phone ? t('patients.errors.invalidPhone') : ''} />} />
            <Controller name="password" control={control} rules={{ required: true, minLength: 8 }}
              render={({ field }) => <Input {...field} id="input-password" type="password" label={t('patients.fields.password')} error={errors.password ? t('patients.errors.minPassword') : ''} />} />
            <div className="grid grid-cols-2 gap-4">
              <Controller name="age" control={control} render={({ field }) => <Input {...field} id="input-age" type="number" label={t('patients.fields.age')} />} />
              <Controller name="job" control={control} render={({ field }) => <Input {...field} id="input-job" label={t('patients.fields.job')} />} />
            </div>
            <Controller name="address" control={control} render={({ field }) => <Input {...field} id="input-address" label={t('patients.fields.address')} />} />
            <Controller name="referringDoctor" control={control} render={({ field }) => <Input {...field} id="input-referring-doctor" label={t('patients.fields.referringDoctor')} />} />
            <Controller name="injuryDescription" control={control}
              render={({ field }) => (
                <div>
                  <label className="block text-sm font-medium text-surface-700 mb-1">{t('patients.fields.injuryDescription')}</label>
                  <textarea {...field} id="input-injury" rows={3} className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:outline-none" />
                </div>
              )} />
          </div>
        </div>

        {/* Section 2: Billing */}
        <div>
          <SectionTitle label={t('patients.sections.billing')} />
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-1">{t('patients.fields.company')}</label>
              <Controller name="companyId" control={control} defaultValue=""
                render={({ field }) => (
                  <select {...field} id="select-company" className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm">
                    <option value="">{t('patients.noBilling')}</option>
                    {companies.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                )} />
            </div>
            {selectedCompany && (
              <div>
                <label className="block text-sm font-medium text-surface-700 mb-1">{t('patients.fields.contract')}</label>
                <Controller name="contractId" control={control} defaultValue=""
                  render={({ field }) => (
                    <select {...field} id="select-contract" disabled={loadingContracts} className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm">
                      <option value="">{loadingContracts ? '...' : t('patients.selectContract')}</option>
                      {contracts.map(c => <option key={c._id} value={c._id}>{c.packageSize} {t('patients.contractSession')} — {c.pricePerSession} {t('patients.currency')}</option>)}
                    </select>
                  )} />
              </div>
            )}
            {!selectedCompany && (
              <Controller name="selfPayPrice" control={control} rules={{ required: !selectedCompany }}
                render={({ field }) => <Input {...field} id="input-self-pay" type="number" min="0" label={t('patients.fields.selfPayPrice')} dir="ltr" error={errors.selfPayPrice ? t('patients.errors.required') : ''} />} />
            )}
          </div>
        </div>

        {/* Section 3: Schedule & Limits */}
        <div>
          <SectionTitle label={t('patients.sections.schedule')} />
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-surface-700 mb-2">{t('patients.fields.weeklySchedule')}</label>
              <Controller name="weeklySchedule" control={control} defaultValue={[]}
                render={({ field }) => (
                  <div className="flex flex-wrap gap-2">
                    {DAYS.map(day => {
                      const checked = field.value?.includes(day);
                      return (
                        <button key={day} type="button" id={`day-${day}`}
                          onClick={() => field.onChange(checked ? field.value.filter(d => d !== day) : [...(field.value || []), day])}
                          className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${checked ? 'bg-primary-100 border-primary-500 text-primary-700' : 'bg-white border-surface-200 text-surface-600'}`}>
                          {t(`patients.days.${day}`)}
                        </button>
                      );
                    })}
                  </div>
                )} />
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Controller name="maxSessionsPerDay" control={control} render={({ field }) => <Input {...field} id="input-max-day" type="number" min="1" label={t('patients.fields.maxPerDay')} />} />
              <Controller name="maxSessionsPerWeek" control={control} render={({ field }) => <Input {...field} id="input-max-week" type="number" min="1" label={t('patients.fields.maxPerWeek')} />} />
              <Controller name="maxSessionsPerMonth" control={control} render={({ field }) => <Input {...field} id="input-max-month" type="number" min="1" label={t('patients.fields.maxPerMonth')} />} />
            </div>
          </div>
        </div>

        {/* Duplicate phone warning */}
        {duplicateWarning && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-sm text-amber-800 mb-3">{t('patients.duplicatePhone')}</p>
            <div className="flex gap-3">
        <Button id="btn-confirm-duplicate" type="button" variant="warning" size="sm" onClick={handleSubmit(d => onSubmit(d, true))}>{t('patients.duplicateContinue')}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setDuplicateWarning(false)}>{t('common.cancel')}</Button>
            </div>
          </div>
        )}

        {submitError && <p className="text-sm text-red-600">{submitError}</p>}

        <Button id="btn-submit-registration" type="submit" className="w-full" loading={isSubmitting}>
          {t('patients.register')}
        </Button>
      </form>
    </div>
  );
}
