import { useTranslation } from 'react-i18next';
import LanguageToggle from './components/atoms/LanguageToggle';

function App() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-surface-50 text-surface-900">
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-surface-200">
        <h1 className="text-xl font-bold text-primary-700">{t('app.name')}</h1>
        <LanguageToggle />
      </header>
      <main className="p-6">
        <p className="text-surface-600">{t('auth.welcome')}</p>
      </main>
    </div>
  );
}

export default App;
