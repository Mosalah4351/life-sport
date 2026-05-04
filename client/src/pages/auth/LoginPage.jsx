import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import LanguageToggle from '../../components/atoms/LanguageToggle';

// Role → route mapping
const ROLE_ROUTES = {
  admin: '/',
  receptionist: '/checkins',
  physio: '/physio',
  patient: '/portal',
};

export default function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login, loading, error, clearError } = useAuth();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    try {
      const data = await login(phone, password);
      const role = data?.user?.role || 'admin';
      navigate(ROLE_ROUTES[role] || '/', { replace: true });
    } catch {
      // Error already dispatched to Redux store
    }
  };

  // Map API error messages to i18n keys
  const getErrorKey = (msg = '') => {
    if (msg.toLowerCase().includes('lock')) return 'auth.accountLocked';
    if (msg.toLowerCase().includes('inactive')) return 'auth.accountInactive';
    return 'auth.loginError';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-surface-50 px-4 relative">
      {/* Language toggle — top-end corner (logical, RTL-safe) */}
      <div className="absolute top-4 end-4">
        <LanguageToggle />
      </div>

      <div className="w-full max-w-sm">
        {/* Brand */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 mx-auto mb-4 bg-primary-600 rounded-2xl flex items-center justify-center">
            <svg
              className="w-8 h-8 text-white"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
              />
            </svg>
          </div>
          <h1 className="text-2xl font-bold text-surface-900">{t('app.name')}</h1>
          <p className="text-surface-500 mt-1 text-sm">{t('app.tagline')}</p>
        </div>

        {/* Login card */}
        <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-6">
          <h2 className="text-lg font-semibold text-surface-900 mb-6">
            {t('auth.login')}
          </h2>

          {/* Error alert */}
          {error && (
            <div
              className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm"
              role="alert"
            >
              {t(getErrorKey(error))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              id="login-phone"
              label={t('auth.phone')}
              type="tel"
              placeholder={t('auth.phonePlaceholder')}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              dir="ltr"
              autoComplete="tel"
              inputMode="numeric"
            />

            <Input
              id="login-password"
              label={t('auth.password')}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />

            <Button
              id="login-submit"
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={!phone || !password}
              className="w-full mt-2"
            >
              {t('auth.loginButton')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
