import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDispatch, useSelector } from 'react-redux';
import { 
  selectClinicalSession, 
  selectIsClinicalModalOpen, 
  selectCanProceed,
  closeModal,
  acknowledgeDoctorNote
} from '../../store/slices/clinicalSlice';
import Modal from '../atoms/Modal';
import { AlertCircle, FileText, CheckCircle, Activity, ChevronRight } from 'lucide-react';

const CheckinClinicalModal = ({ patientId }) => {
  const { t, i18n } = useTranslation();
  const dispatch = useDispatch();
  
  const isOpen = useSelector(selectIsClinicalModalOpen);
  const sessionData = useSelector(selectClinicalSession);
  const canProceed = useSelector(selectCanProceed);
  
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !sessionData) return null;

  const handleAcknowledge = async (noteId) => {
    try {
      await dispatch(acknowledgeDoctorNote({ patientId, noteId, ackData: {} })).unwrap();
    } catch (err) {
      console.error('Failed to acknowledge doctor note', err);
    }
  };

  const handleProceed = () => {
    if (canProceed) {
      dispatch(closeModal());
    }
  };

  const unreadDoctorNotes = sessionData.doctorVisitNotes?.filter(n => !n.acknowledged) || [];
  const hasUnreadDoctorNotes = unreadDoctorNotes.length > 0;

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={() => {}} // Block explicit close, must proceed
      title={t('clinical.modalTitle', 'Clinical Requirements')}
      size="lg"
    >
      <div className="space-y-6 max-h-[70vh] overflow-y-auto px-1 py-2">
        
        {/* Doctor Notes (Blocking) */}
        {sessionData.doctorVisitNotes?.length > 0 && (
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-surface-900 pb-2 border-b border-surface-200">
              <FileText className="w-5 h-5 text-blue-600" />
              {t('clinical.doctorNotes', 'Doctor Notes')}
              {hasUnreadDoctorNotes && (
                <span className="bg-red-100 text-red-700 text-xs px-2 py-0.5 rounded-full font-medium ml-auto">
                  {t('clinical.actionRequired', 'Action Required')}
                </span>
              )}
            </h3>
            
            <div className="space-y-3">
              {sessionData.doctorVisitNotes.map(note => (
                <div key={note._id} className={`p-4 rounded-lg border ${note.acknowledged ? 'bg-surface-50 border-surface-200 opacity-60' : 'bg-red-50 border-red-200'}`}>
                  <div className="flex flex-col sm:flex-row justify-between gap-4">
                    <div>
                      <p className={`font-medium ${note.acknowledged ? 'text-surface-700' : 'text-red-900'}`}>{note.body}</p>
                      <p className="text-xs text-surface-500 mt-1">{note.doctorType}</p>
                    </div>
                    {!note.acknowledged ? (
                      <button 
                        onClick={() => handleAcknowledge(note._id)}
                        className="shrink-0 whitespace-nowrap bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                      >
                        {t('clinical.acknowledgeBtn', 'Acknowledge')}
                      </button>
                    ) : (
                      <div className="shrink-0 flex items-center gap-1.5 text-emerald-600 font-medium text-sm">
                        <CheckCircle className="w-4 h-4" />
                        {t('clinical.acknowledged', 'Acknowledged')}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Clinical Notes (Info) */}
        {sessionData.clinicalNotes?.length > 0 && (
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-surface-900 pb-2 border-b border-surface-200">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              {t('clinical.notes', 'Clinical Notes')}
            </h3>
            
            <div className="space-y-2">
              {sessionData.clinicalNotes.map(note => (
                <div key={note._id} className="flex items-start gap-3 p-3 bg-surface-50 rounded border border-surface-100">
                  <AlertCircle className={`w-5 h-5 shrink-0 mt-0.5 ${note.severity === 'critical' ? 'text-red-500' : note.severity === 'warning' ? 'text-amber-500' : 'text-blue-500'}`} />
                  <p className="text-surface-800">{note.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Treatment Program */}
        {sessionData.treatmentProgram?.length > 0 && (
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-surface-900 pb-2 border-b border-surface-200">
              <Activity className="w-5 h-5 text-primary-600" />
              {t('clinical.treatment', 'Treatment Program')}
            </h3>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {sessionData.treatmentProgram.filter(t => t.isActive).map((item, idx) => (
                <div key={idx} className="bg-white border border-surface-200 p-3 rounded-lg text-center shadow-sm">
                  <p className="font-medium text-surface-900 text-sm">{item.modality}</p>
                  <p className="text-primary-600 text-xs font-semibold mt-1">{item.durationMinutes} {t('common.minutes', 'min')}</p>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      <div className="mt-8 pt-4 border-t border-surface-200 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="text-sm font-medium">
          {!canProceed ? (
            <span className="text-red-600 flex items-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {t('clinical.blockingMessage', 'Acknowledge all required notes to proceed')}
            </span>
          ) : (
            <span className="text-emerald-600 flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              {t('clinical.readyToProceed', 'Ready to proceed to session')}
            </span>
          )}
        </div>
        
        <button
          onClick={handleProceed}
          disabled={!canProceed}
          className={`flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all w-full sm:w-auto
            ${canProceed 
              ? 'bg-primary-600 hover:bg-primary-700 text-white shadow-sm hover:shadow' 
              : 'bg-surface-100 text-surface-400 cursor-not-allowed'
            }`}
        >
          {t('clinical.proceedBtn', 'Proceed to Session')}
          <ChevronRight className={`w-4 h-4 ${i18n.language === 'ar' ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </Modal>
  );
};

export default CheckinClinicalModal;
