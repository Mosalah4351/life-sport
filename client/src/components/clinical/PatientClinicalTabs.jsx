import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, AlertCircle, Info, FileText, CheckCircle, Activity, Plus } from 'lucide-react';
import clinicalService from '../../../services/clinicalService';

const PatientClinicalTabs = ({ patientId }) => {
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';
  
  const [activeTab, setActiveTab] = useState('clinical');
  const [sessionData, setSessionData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSession = async () => {
    try {
      setIsLoading(true);
      const data = await clinicalService.getClinicalSession(patientId);
      setSessionData(data);
    } catch (err) {
      console.error('Failed to load clinical data', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSession();
  }, [patientId]);

  if (isLoading) {
    return <div className="p-4 text-center text-surface-500">{t('common.loading', 'Loading...')}</div>;
  }

  const tabs = [
    { id: 'clinical', label: t('clinical.notes', 'Clinical Notes'), icon: AlertCircle },
    { id: 'doctor', label: t('clinical.doctorNotes', 'Doctor Notes'), icon: FileText },
    { id: 'treatment', label: t('clinical.treatment', 'Treatment Program'), icon: Activity }
  ];

  return (
    <div className="bg-white rounded-xl shadow-sm border border-surface-200 mt-6 overflow-hidden">
      {/* Tabs Header */}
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

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === 'clinical' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.notes', 'Clinical Notes')}</h3>
              <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                <Plus className="w-4 h-4" />
                {t('common.add', 'Add')}
              </button>
            </div>
            
            {sessionData?.clinicalNotes?.length === 0 ? (
              <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                {t('clinical.noNotes', 'No clinical notes recorded.')}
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
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.doctorNotes', 'Doctor Notes')}</h3>
              <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                <Plus className="w-4 h-4" />
                {t('common.add', 'Add')}
              </button>
            </div>

            {sessionData?.doctorVisitNotes?.length === 0 ? (
              <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                {t('clinical.noDoctorNotes', 'No doctor visit notes recorded.')}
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
                          {t('clinical.acknowledged', 'Acknowledged')}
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
              <h3 className="text-lg font-semibold text-surface-900">{t('clinical.treatment', 'Treatment Program')}</h3>
              <button className="flex items-center gap-2 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                <Plus className="w-4 h-4" />
                {t('common.edit', 'Edit')}
              </button>
            </div>

            {sessionData?.treatmentProgram?.length === 0 ? (
              <div className="text-center py-8 text-surface-500 bg-surface-50 rounded-lg border border-dashed border-surface-200">
                {t('clinical.noTreatment', 'No treatment program assigned.')}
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
                        {item.durationMinutes} {t('common.minutes', 'min')}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientClinicalTabs;
