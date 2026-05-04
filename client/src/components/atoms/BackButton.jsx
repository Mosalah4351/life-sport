import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const BackButton = ({ to, label, className = '' }) => {
  const navigate = useNavigate();
  const { t, i18n } = useTranslation();
  const isRTL = i18n.language === 'ar';

  return (
    <button
      onClick={() => to ? navigate(to) : navigate(-1)}
      className={`flex items-center gap-2 text-sm font-medium text-surface-500 hover:text-primary-600 transition-colors no-print ${className}`}
    >
      {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
      <span>{label || t('common.back', 'Back')}</span>
    </button>
  );
};

export default BackButton;
