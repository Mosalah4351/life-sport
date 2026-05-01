import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import Button from '../atoms/Button';
import Badge from '../atoms/Badge';
import clinicalService from '../../services/clinicalService';

/**
 * Clinical Management Section (Phase 5)
 * Allows Admin/Physio to manage clinical notes, doctor visits, and treatment programs.
 */
const ClinicalManagement = ({ patient, onUpdate }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  // Form states
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteBody, setNoteBody] = useState('');
  const [noteSeverity, setNoteSeverity] = useState('info');

  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [doctorBody, setDoctorBody] = useState('');
  const [doctorType, setDoctorType] = useState('');
  const [doctorInstructions, setDoctorInstructions] = useState('');

  const [isEditingProgram, setIsEditingProgram] = useState(false);
  const [programRows, setProgramRows] = useState(patient.treatmentProgram || []);

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteBody) return;
    setLoading(true);
    try {
      await clinicalService.addClinicalNote(patient._id || patient.id, {
        body: noteBody,
        severity: noteSeverity
      });
      setNoteBody('');
      setShowNoteForm(false);
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddDoctorVisit = async (e) => {
    e.preventDefault();
    if (!doctorBody || !doctorType) return;
    setLoading(true);
    try {
      await clinicalService.addDoctorVisitNote(patient._id || patient.id, {
        body: doctorBody,
        doctorType,
        instructions: doctorInstructions,
        visitDate: new Date()
      });
      setDoctorBody('');
      setDoctorType('');
      setDoctorInstructions('');
      setShowDoctorForm(false);
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProgram = async () => {
    setLoading(true);
    try {
      await clinicalService.updateTreatmentProgram(patient._id || patient.id, programRows);
      setIsEditingProgram(false);
      onUpdate();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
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

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'critical': return 'critical';
      case 'warning': return 'warning';
      case 'info': return 'info';
      default: return 'neutral';
    }
  };

  return (
    <div className="space-y-8">
      {/* Clinical Notes */}
      <div className="bg-white rounded-xl border border-surface-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-surface-900">{t('clinical.clinical_notes')}</h2>
          <Button size="sm" onClick={() => setShowNoteForm(!showNoteForm)}>
            {showNoteForm ? t('common.cancel') : t('clinical.add_note')}
          </Button>
        </div>

        {showNoteForm && (
          <form onSubmit={handleAddNote} className="mb-6 p-4 bg-surface-50 rounded-lg space-y-4">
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
              <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('patients.fields.notes')}</label>
              <textarea 
                value={noteBody} 
                onChange={(e) => setNoteBody(e.target.value)}
                className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                rows="3"
              />
            </div>
            <Button type="submit" loading={loading} className="w-full">{t('common.save')}</Button>
          </form>
        )}

        <div className="space-y-3">
          {patient.clinicalNotes?.filter(n => n.isActive).length === 0 ? (
            <p className="text-sm text-surface-400 italic">{t('checkins.session.no_notes')}</p>
          ) : (
            patient.clinicalNotes?.filter(n => n.isActive).map(note => (
              <div 
                key={note._id} 
                className={`flex justify-between items-start p-3 rounded-lg border ${
                  note.severity === 'critical' ? 'bg-red-50 border-red-100' : 
                  note.severity === 'info' ? 'bg-blue-50 border-blue-100' : 
                  note.severity === 'warning' ? 'bg-amber-50 border-amber-100' : 
                  'bg-surface-50 border-transparent'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <Badge variant={getSeverityBadge(note.severity)}>{t(`checkins.session.${note.severity}`)}</Badge>
                    <span className="text-[10px] text-surface-400">{new Date(note.createdAt).toLocaleDateString()}</span>
                  </div>
                  <p className="text-sm text-surface-700">{note.body}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Doctor Visit Notes */}
      <div className="bg-white rounded-xl border border-surface-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-surface-900">{t('clinical.doctor_notes')}</h2>
          <Button size="sm" onClick={() => setShowDoctorForm(!showDoctorForm)}>
            {showDoctorForm ? t('common.cancel') : t('clinical.add_doctor_visit')}
          </Button>
        </div>

        {showDoctorForm && (
          <form onSubmit={handleAddDoctorVisit} className="mb-6 p-4 bg-surface-50 rounded-lg space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.doctor_type')}</label>
                <input 
                  type="text" 
                  value={doctorType} 
                  onChange={(e) => setDoctorType(e.target.value)}
                  className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                  placeholder="e.g. Orthopedic"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('clinical.visit_date')}</label>
                <input type="text" disabled value={new Date().toLocaleDateString()} className="w-full bg-surface-100 border border-surface-200 rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-surface-500 uppercase mb-1">{t('patients.fields.notes')}</label>
              <textarea 
                value={doctorBody} 
                onChange={(e) => setDoctorBody(e.target.value)}
                className="w-full border border-surface-200 rounded-lg px-3 py-2 text-sm"
                rows="3"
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
            <Button type="submit" loading={loading} className="w-full">{t('common.save')}</Button>
          </form>
        )}

        <div className="space-y-4">
          {patient.doctorVisitNotes?.length === 0 ? (
            <p className="text-sm text-surface-400 italic">{t('checkins.session.no_notes')}</p>
          ) : (
            patient.doctorVisitNotes?.map(note => (
              <div key={note._id} className="p-4 border border-surface-100 rounded-lg">
                <div className="flex justify-between items-start mb-2">
                  <span className="text-xs font-bold text-primary-700 bg-primary-50 px-2 py-0.5 rounded uppercase">
                    {note.doctorType}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-surface-400">{new Date(note.visitDate).toLocaleDateString()}</span>
                    {note.acknowledged ? (
                      <Badge variant="success">{t('checkins.session.acknowledged')}</Badge>
                    ) : (
                      <Badge variant="critical">{t('checkins.session.unread')}</Badge>
                    )}
                  </div>
                </div>
                <p className="text-sm text-surface-700 mb-2">{note.body}</p>
                {note.instructions && (
                  <p className="text-xs text-surface-500 italic font-medium">
                    {t('clinical.instructions')}: {note.instructions}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Treatment Program */}
      <div className="bg-white rounded-xl border border-surface-200 p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-surface-900">{t('checkins.session.treatment_program')}</h2>
          <Button size="sm" onClick={() => {
            if (isEditingProgram) handleUpdateProgram();
            else setIsEditingProgram(true);
          }} loading={loading}>
            {isEditingProgram ? t('common.save') : t('common.edit')}
          </Button>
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
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => setProgramRows(programRows.filter((_, i) => i !== idx))}
                  className="text-red-500 hover:text-red-700"
                >
                  ✕
                </Button>
              </div>
            ))}
            <Button variant="outline" size="sm" onClick={addProgramRow} className="w-full border-dashed">
              + {t('clinical.update_treatment')}
            </Button>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-surface-200 text-sm">
             <table className="w-full text-left">
              <thead className="bg-surface-50 text-surface-500">
                <tr>
                  <th className="px-4 py-2 font-medium">{t('checkins.session.modality')}</th>
                  <th className="px-4 py-2 font-medium">{t('checkins.session.duration')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-100">
                {patient.treatmentProgram?.filter(t => t.isActive).length === 0 ? (
                  <tr><td colSpan="2" className="px-4 py-4 text-surface-400 italic text-center">{t('checkins.session.no_program')}</td></tr>
                ) : (
                  patient.treatmentProgram?.filter(t => t.isActive).map((row, idx) => (
                    <tr key={idx}>
                      <td className="px-4 py-2 font-medium text-surface-700">{row.modality}</td>
                      <td className="px-4 py-2 text-surface-600">{row.durationMinutes} {t('clinical.minutes')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ClinicalManagement;
