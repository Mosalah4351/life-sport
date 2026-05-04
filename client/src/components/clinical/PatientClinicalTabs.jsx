import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Info, FileText, CheckCircle, Activity, Plus } from 'lucide-react';
import clinicalService from '../../../services/clinicalService';
import Button from '../../atoms/Button';

const PatientClinicalTabs = ({ patientId }) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  const [activeTab, setActiveTab] = useState('clinical');
  const [sessionData, setSessionData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteBody, setNoteBody] = useState('');
  const [noteSeverity, setNoteSeverity] = useState('info');

  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [doctorBody, setDoctorBody] = useState('');
  const [doctorType, setDoctorType] = useState('');
  const [doctorInstructions, setDoctorInstructions] = useState('');

  const [isEditingProgram, setIsEditingProgram] = useState(false);
  const [programRows, setProgramRows] = useState([]);

  const fetchSession = async () => {
    try {
      setIsLoading(true);
      const data = await clinicalService.getClinicalSession(patientId);
      setSessionData(data);
      setProgramRows(data?.treatmentProgram || []);
    } catch (_err) {
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [patientId]);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteBody) return;
    setSaving(true);
    try {
      await clinicalService.addClinicalNote(patientId, { body: noteBody, severity: noteSeverity });
      setNoteBody('');
      setNoteSeverity('info');
      setShowNoteForm(false);
      fetchSession();
    } catch (_err) {
    } finally {
      setSaving(false);
    }
  };

  const handleAddDoctorVisit = async (e) => {
    e.preventDefault();
    if (!doctorBody || !doctorType) return;
    setSaving(true);
    try {
      await clinicalService.addDoctorVisitNote(patientId, {
        body: doctorBody,
        doctorType,
        instructions: doctorInstructions,
        visitDate: new Date()
      });
      setDoctorBody('');
      setDoctorType('');
      setDoctorInstructions('');
      setShowDoctorForm(false);
      fetchSession();
    } catch (_err) {
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProgram = async () => {
    setSaving(true);
    try {
      await clinicalService.updateTreatmentProgram(patientId, programRows);
      setIsEditingProgram(false);
      fetchSession();
    } catch (_err) {
    } finally {
      setSaving(false);
    }
  };

  const addProgramRow = () => {
    setProgramRows([...programRows, { modality: '', durationMinutes: 15, isActive: true }]);
  };

  const updateProgramRow = (index, field, value) => {
    const newRows = [...programRows];
    newRows[index] = { ...newRows[index], [field]: value };
    setProgramRows(newRows);
  };

  if (isLoading) {
    return <div className="p-4 text-center text-surface-500">{t('common.loading')}</div>;
  }

  const tabs = [
    { id: 'clinical', label: t('clinical.clinical_notes'), icon: AlertCircle },
    { id: 'doctor', label: t('clinical.doctor_notes'), icon: FileText },
    { id: 'treatment', label: t('clinical.treatment_program'), icon: Activity }
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-surface-200 mt-6 overflow-hidden">
      <div className="flex border-b border-surface-200 overflow-x-auto">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-6 py-4 text-sm font-medium transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'text-primary-600 border-b-2 border-primary-600 bg-primary-50/50'
                : 'text-surface-500 hover:text-surface-700 hover:bg-surface-50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
          </button>
        ))}
      </div>

      <div className="p-6">
        {activeTab === 'clinical' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.clinical_notes')}</h3>
              <button
                onClick={() => setShowNoteForm(!showNoteForm)}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                {showNoteForm ? t('common.cancel') : t('clinical.add_note')}
              </button>
            </div>

            {showNoteForm && (
              <form onSubmit={handleAddNote} className="mb-6 p-4 bg-surface-50 rounded-lg space-y-4 border border-surface-200">
                <div>
                  <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.severity')}</label>
                  <select
                    value={noteSeverity}
                    onChange={(e) => setNoteSeverity(e.target.value)}
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="info">{t('checkins.session.info')}</option>
                    <option value="warning">{t('checkins.session.warning')}</option>
                    <option value="critical">{t('checkins.session.critical')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.clinical_notes')}</label>
                  <textarea
                    value={noteBody}
                    onChange={(e) => setNoteBody(e.target.value)}
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                    rows={3}
                  />
                </div>
                <Button type="submit" loading={saving} className="w-full">{t('common.save')}</Button>
              </form>
            )}

            {sessionData?.clinicalNotes?.length === 0 ? (
              <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                {t('checkins.session.no_notes')}
              </div>
            ) : (
              <div className="space-y-3">
                {sessionData?.clinicalNotes?.map(note => (
                  <div key={note._id} className="p-4 rounded-lg border border-surface-200 bg-white shadow-sm flex items-start gap-3">
                    {note.severity === 'critical' ? (
                      <AlertCircle className="w-5 h-5 text-red-500 mt-0.5 shrink-0" />
                    ) : note.severity === 'warning' ? (
                      <AlertCircle className="w-5 h-5 text-amber-500 mt-0.5 shrink-0" />
                    ) : (
                      <Info className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-surface-900">{note.body}</p>
                      <p className="text-xs text-surface-500 mt-1">
                        {new Date(note.createdAt).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'doctor' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.doctor_notes')}</h3>
              <button
                onClick={() => setShowDoctorForm(!showDoctorForm)}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                {showDoctorForm ? t('common.cancel') : t('clinical.add_doctor_visit')}
              </button>
            </div>

            {showDoctorForm && (
              <form onSubmit={handleAddDoctorVisit} className="mb-6 p-4 bg-surface-50 rounded-lg space-y-4 border border-surface-200">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.doctor_type')}</label>
                    <input
                      type="text"
                      value={doctorType}
                      onChange={(e) => setDoctorType(e.target.value)}
                      className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.visit_date')}</label>
                    <input type="text" disabled value={new Date().toLocaleDateString()} className="w-full bg-surface-100 border border-surface-200 rounded-lg px-3 py-2 text-sm" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.doctor_notes')}</label>
                  <textarea
                    value={doctorBody}
                    onChange={(e) => setDoctorBody(e.target.value)}
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                    rows={3}
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.instructions')}</label>
                  <input
                    type="text"
                    value={doctorInstructions}
                    onChange={(e) => setDoctorInstructions(e.target.value)}
                    className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <Button type="submit" loading={saving} className="w-full">{t('common.save')}</Button>
              </form>
            )}

            {sessionData?.doctorVisitNotes?.length === 0 ? (
              <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                {t('checkins.session.no_notes')}
              </div>
            ) : (
              <div className="space-y-3">
                {sessionData?.doctorVisitNotes?.map(note => (
                  <div key={note._id} className={`p-4 rounded-lg border ${note.acknowledged ? 'bg-surface-50 border-surface-200' : 'bg-blue-50 border-blue-200'}`}>
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <FileText className={`w-5 h-5 mt-0.5 shrink-0 ${note.acknowledged ? 'text-surface-400' : 'text-blue-500'}`} />
                        <div>
                          <p className={`font-medium ${note.acknowledged ? 'text-surface-700' : 'text-surface-900'}`}>{note.body}</p>
                          <div className="flex items-center gap-2 mt-2 text-xs text-surface-500">
                            <span className="bg-white px-2 py-1 rounded border border-surface-200">{note.doctorType}</span>
                            <span>{new Date(note.visitDate).toLocaleDateString(isRTL ? 'ar-EG' : 'en-US')}</span>
                          </div>
                        </div>
                      </div>
                      {note.acknowledged && (
                        <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full shrink-0">
                          <CheckCircle className="w-3.5 h-3.5" />
                          {t('checkins.session.acknowledged')}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'treatment' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.treatment_program')}</h3>
              <button
                onClick={() => {
                  if (isEditingProgram) handleSaveProgram();
                  else setIsEditingProgram(true);
                }}
                disabled={saving}
                className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
              >
                {isEditingProgram ? t('common.save') : t('common.edit')}
              </button>
            </div>

            {isEditingProgram ? (
              <div className="space-y-3">
                {programRows.map((row, idx) => (
                  <div key={idx} className="flex gap-3 items-end p-3 bg-surface-50 rounded-lg border border-surface-100">
                    <div className="flex-1">
                      <label className="block text-[10px] font-bold text-surface-400 uppercase mb-1">{t('checkins.session.modality')}</label>
                      <input
                        type="text"
                        value={row.modality}
                        onChange={(e) => updateProgramRow(idx, 'modality', e.target.value)}
                        className="w-full border border-surface-200 rounded-lg px-2 py-1.5 text-sm"
                      />
                    </div>
                    <div className="w-24">
                      <label className="block text-[10px] font-bold text-surface-400 uppercase mb-1">{t('checkins.session.duration')}</label>
                      <input
                        type="number"
                        value={row.durationMinutes}
                        onChange={(e) => updateProgramRow(idx, 'durationMinutes', Number(e.target.value))}
                        className="w-full border border-surface-200 rounded-lg px-2 py-1.5 text-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setProgramRows(programRows.filter((_, i) => i !== idx))}
                      className="text-red-500 hover:text-red-700 px-2 py-1.5 text-sm font-bold"
                    >
                      ✕
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={addProgramRow}
                  className="w-full border-2 border-dashed border-surface-200 rounded-lg py-2 text-sm text-primary-600 font-medium hover:bg-surface-50 transition-colors"
                >
                  + {t('clinical.update_treatment')}
                </button>
              </div>
            ) : (
              <>
                {sessionData?.treatmentProgram?.length === 0 ? (
                  <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                    {t('checkins.session.no_program')}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {sessionData?.treatmentProgram?.map((item, idx) => (
                      <div key={idx} className={`p-4 rounded-lg border flex justify-between items-center ${item.isActive ? 'bg-white border-surface-200 shadow-sm' : 'bg-surface-50 border-surface-200 opacity-60'}`}>
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center ${item.isActive ? 'bg-primary-100 text-primary-600' : 'bg-surface-200 text-surface-500'}`}>
                            <Activity className="w-4 h-4" />
                          </div>
                          <span className="font-medium text-surface-900">{item.modality}</span>
                        </div>
                        {item.isActive && (
                          <span className="text-sm font-medium text-surface-600 bg-surface-100 px-2 py-1 rounded">
                            {item.durationMinutes} {t('clinical.minutes')}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientClinicalTabs;
