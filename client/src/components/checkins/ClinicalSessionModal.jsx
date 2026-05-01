import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from '../atoms/Modal';
import Button from '../atoms/Button';
import Badge from '../atoms/Badge';
import Spinner from '../atoms/Spinner';
import clinicalService from '../../services/clinicalService';

/**
 * Clinical Session Modal (Phase 5)
 * D-01: Displays clinical summary during check-in for physios/admins.
 * D-04: Enforces doctor note acknowledgment gate.
 */
const ClinicalSessionModal = ({ isOpen, patientId, attendanceId, onProceed, onCancel }) => {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [acks, setAcks] = useState({
    doctorNotes: {},
    clinicalNotes: {}
  });

  useEffect(() => {
    if (isOpen && patientId) {
      fetchSessionData();
    }
  }, [isOpen, patientId]);

  const fetchSessionData = async () => {
    try {
      setLoading(true);
      setError(null);
      const payload = await clinicalService.getClinicalSession(patientId);
      setData(payload);
      
      // Initialize local acks for doctor notes
      const initialDocAcks = {};
      payload.doctorVisitNotes.forEach(note => {
        if (note.acknowledged) initialDocAcks[note._id] = true;
      });
      setAcks(prev => ({ ...prev, doctorNotes: initialDocAcks }));
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching clinical session:', err);
      setError(t('common.error'));
      setLoading(false);
    }
  };

  const handleAckDoctorNote = async (noteId) => {
    try {
      await clinicalService.acknowledgeDoctorNote(patientId, noteId, { comment: 'Acknowledged at check-in' });
      setAcks(prev => ({
        ...prev,
        doctorNotes: { ...prev.doctorNotes, [noteId]: true }
      }));
    } catch (err) {
      console.error('Error acknowledging doctor note:', err);
    }
  };

  const handleAckClinicalNote = async (noteId) => {
    if (!attendanceId) return;
    try {
      await clinicalService.acknowledgeClinicalNote(attendanceId, noteId);
      setAcks(prev => ({
        ...prev,
        clinicalNotes: { ...prev.clinicalNotes, [noteId]: true }
      }));
    } catch (err) {
      console.error('Error acknowledging clinical note:', err);
    }
  };

  const canProceed = data?.doctorVisitNotes.every(note => acks.doctorNotes[note._id]) ?? true;

  const getSeverityColor = (severity) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50 border-red-100';
      case 'warning': return 'text-amber-600 bg-amber-50 border-amber-100';
      default: return 'text-blue-600 bg-blue-50 border-blue-100';
    }
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onCancel} 
      title={t('checkins.session.title')}
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
        {loading ? (
          <div className="flex justify-center py-12"><Spinner size="lg" /></div>
        ) : error ? (
          <div className="p-4 bg-red-50 text-red-600 rounded-xl">{error}</div>
        ) : (
          <>
            {/* Clinical Notes Section */}
            <section>
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t('checkins.session.clinical_notes')}
              </h3>
              <div className="space-y-2">
                {data.clinicalNotes.length === 0 ? (
                  <p className="text-sm text-slate-400 italic">{t('checkins.session.no_notes')}</p>
                ) : (
                  data.clinicalNotes.map(note => (
                    <div 
                      key={note._id} 
                      className={`p-3 rounded-lg border flex justify-between items-start gap-4 ${getSeverityColor(note.severity)}`}
                    >
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-bold text-xs uppercase">{t(`checkins.session.${note.severity}`)}</span>
                          <span className="text-[10px] opacity-70">
                            {new Date(note.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm font-medium">{note.body}</p>
                      </div>
                      {!acks.clinicalNotes[note._id] && (
                        <button 
                          onClick={() => handleAckClinicalNote(note._id)}
                          className="shrink-0 text-xs font-bold underline hover:opacity-80"
                        >
                          {t('checkins.session.acknowledge')}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Doctor Visit Notes Section */}
            <section>
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t('checkins.session.doctor_notes')}
              </h3>
              <div className="space-y-3">
                {data.doctorVisitNotes.length === 0 ? (
                  <p className="text-sm text-slate-400 italic">{t('checkins.session.no_notes')}</p>
                ) : (
                  data.doctorVisitNotes.map(note => (
                    <div key={note._id} className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="text-xs font-bold text-primary-700 bg-primary-50 px-2 py-0.5 rounded uppercase mr-2">
                            {note.doctorType}
                          </span>
                          <span className="text-xs text-slate-500">
                            {new Date(note.visitDate).toLocaleDateString()}
                          </span>
                        </div>
                        {acks.doctorNotes[note._id] ? (
                          <Badge variant="success">{t('checkins.session.acknowledged')}</Badge>
                        ) : (
                          <Badge variant="critical">{t('checkins.session.unread')}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-slate-700 mb-3">{note.body}</p>
                      {note.instructions && (
                        <div className="text-xs bg-white p-2 rounded border border-slate-100 text-slate-600 mb-3 italic">
                          <strong>{t('clinical.instructions')}:</strong> {note.instructions}
                        </div>
                      )}
                      {!acks.doctorNotes[note._id] && (
                        <Button 
                          size="sm" 
                          className="w-full" 
                          onClick={() => handleAckDoctorNote(note._id)}
                        >
                          {t('checkins.session.acknowledge')}
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Treatment Program Section */}
            <section>
              <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-3">
                {t('checkins.session.treatment_program')}
              </h3>
              {data.treatmentProgram.filter(t => t.isActive).length === 0 ? (
                <p className="text-sm text-slate-400 italic">{t('checkins.session.no_program')}</p>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-slate-500 font-medium">
                      <tr>
                        <th className="px-4 py-2">{t('checkins.session.modality')}</th>
                        <th className="px-4 py-2">{t('checkins.session.duration')}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.treatmentProgram.filter(t => t.isActive).map((item, idx) => (
                        <tr key={idx}>
                          <td className="px-4 py-2 font-medium text-slate-700">{item.modality}</td>
                          <td className="px-4 py-2 text-slate-600">{item.durationMinutes}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          </>
        )}
      </div>

      <div className="mt-8 flex gap-3">
        <Button 
          variant="secondary" 
          onClick={onCancel} 
          className="flex-1"
        >
          {t('common.cancel')}
        </Button>
        <Button 
          variant="primary" 
          onClick={onProceed} 
          disabled={loading || !canProceed} 
          className="flex-[2]"
        >
          {t('checkins.session.proceed')}
        </Button>
      </div>
    </Modal>
  );
};

export default ClinicalSessionModal;
