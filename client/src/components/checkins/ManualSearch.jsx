import React, { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { patientService } from '../../services/patientService';
import Input from '../atoms/Input';
import Badge from '../atoms/Badge';
import Spinner from '../atoms/Spinner';

/**
 * Manual Search Component for Patient Check-in.
 * CHK-07: Allows manual selection if QR scan is not possible.
 */
const ManualSearch = ({ onSelect }) => {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);

  // Debounced search logic
  useEffect(() => {
    if (!query || query.trim().length < 2) {
      setResults([]);
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await patientService.list({ search: query });
        setResults(response.data);
      } catch (err) {
        console.error('Search error:', err);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  return (
    <div className="w-full max-w-md mx-auto mt-6">
      <Input
        label={t('checkins.manual_search_label')}
        placeholder={t('checkins.manual_search_placeholder')}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        icon={loading ? <Spinner size="sm" /> : null}
      />

      {results.length > 0 && (
        <div className="mt-2 bg-white rounded-lg shadow-lg border border-slate-200 divide-y divide-slate-100 overflow-hidden max-h-60 overflow-y-auto z-30">
          {results.map((patient) => (
            <button
              key={patient.id}
              onClick={() => onSelect(patient)}
              className="w-full text-start p-3 hover:bg-slate-50 transition-colors flex items-center justify-between"
            >
              <div>
                <p className="font-bold text-slate-900">{patient.name}</p>
                <p className="text-sm text-slate-500 font-mono" dir="ltr">{patient.phone}</p>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Badge 
                  variant={patient.sessionBalance <= 2 ? (patient.sessionBalance === 0 ? 'error' : 'warning') : 'success'}
                >
                  {patient.sessionBalance} {t('patients.sessions')}
                </Badge>
                {patient.status !== 'active' && (
                  <Badge variant="warning" size="sm">
                    {t(`patients.status_${patient.status}`)}
                  </Badge>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      {query.length >= 2 && !loading && results.length === 0 && (
        <p className="text-sm text-slate-500 mt-2 text-center">{t('common.no_results')}</p>
      )}
    </div>
  );
};

export default ManualSearch;
