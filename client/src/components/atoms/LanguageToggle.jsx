import { useTranslation } from 'react-i18next';

export default function LanguageToggle({ variant = 'light' }) {
  const { i18n, t } = useTranslation();

  const toggleLanguage = () => {
    const newLang = i18n.language === 'ar' ? 'en' : 'ar';
    i18n.changeLanguage(newLang);
  };

  const isDark = variant === 'dark';

  return (
    <button
      onClick={toggleLanguage}
      className={`inline-flex items-center gap-2 px-3 py-1.5 text-sm font-medium
                 rounded-lg transition-colors duration-200
                 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500
                 ${isDark
                   ? 'border border-surface-700 bg-surface-800 text-surface-300 hover:bg-surface-700 hover:text-white'
                   : 'border border-surface-200 bg-white text-surface-700 hover:bg-surface-100'
                 }`}
      aria-label={t('language.toggle')}
      id="language-toggle"
      type="button"
    >
      <svg
        className="w-4 h-4"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        strokeWidth={2}
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          d="M3 5h12M9 3v2m1.048 9.5A18.022 18.022 0 016.412 9m6.088 9h7M11 21l5-10 5 10M12.751 5C11.783 10.77 8.07 15.61 3 18.129"
        />
      </svg>
      {t('language.toggle')}
    </button>
  );
}
