import React from 'react';
import { useTranslation } from 'react-i18next';
import { useSelector } from 'react-redux';
import { selectClinicalSession } from '../../store/slices/clinicalSlice';
import { AlertCircle, FileText, CheckCircle, Activity } from 'lucide-react';

const SessionClinicalSummary = () => {
  const { t, i18n } = useTranslation();
  const sessionData = useSelector(selectClinicalSession);
  
  if (!sessionData) return null;

  const hasClinical = sessionData.clinicalNotes?.length > 0;
  const hasDoctor = sessionData.doctorVisitNotes?.length > 0;
  const hasTreatment = sessionData.treatmentProgram?.length > 0;

  if (!hasClinical && !hasDoctor && !hasTreatment) return null;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-surface-200 mt-6 overflow-hidden">
      <div className="bg-surface-50 px-4 py-3 border-b border-surface-200">
        <h3 className="font-semibold text-surface-900 flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary-600" />
          {t('clinical.sessionSummary', 'Session Clinical Summary')}
        </h3>
      </div>
      
      <div className="p-4 space-y-6">
        {hasDoctor && (
          <div>
            <h4 className="text-sm font-medium text-surface-500 mb-3 uppercase tracking-wider">
              {t('clinical.doctorNotes', 'Doctor Notes')}
            </h4>
            <div className="space-y-2">
              {sessionData.doctorVisitNotes.map(note => (
                <div key={note._id} className="flex items-start gap-3 bg-surface-50 p-3 rounded-lg border border-surface-100">
                  <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-surface-900 text-sm">{note.body}</p>
                    <p className="text-xs text-surface-500 mt-1">{note.doctorType}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasClinical && (
          <div>
            <h4 className="text-sm font-medium text-surface-500 mb-3 uppercase tracking-wider">
              {t('clinical.notes', 'Clinical Notes')}
            </h4>
            <div className="space-y-2">
              {sessionData.clinicalNotes.map(note => (
                <div key={note._id} className="flex items-start gap-3 p-2">
                  <AlertCircle className={`w-4 h-4 shrink-0 mt-0.5 ${note.severity === 'critical' ? 'text-red-500' : note.severity === 'warning' ? 'text-amber-500' : 'text-blue-500'}`} />
                  <p className="text-surface-800 text-sm">{note.body}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {hasTreatment && (
          <div>
            <h4 className="text-sm font-medium text-surface-500 mb-3 uppercase tracking-wider">
              {t('clinical.treatment', 'Treatment Program')}
            </h4>
            <div className="flex flex-wrap gap-2">
              {sessionData.treatmentProgram.filter(t => t.isActive).map((item, idx) => (
                <span key={idx} className="inline-flex items-center gap-1.5 bg-primary-50 text-primary-700 border border-primary-100 px-3 py-1.5 rounded-full text-sm font-medium">
                  {item.modality}
                  <span className="text-primary-400 bg-white px-1.5 rounded text-xs">{item.durationMinutes}m</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SessionClinicalSummary;
