import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/atoms/Button';
import LanguageToggle from '../../components/atoms/LanguageToggle';
import { Eye, EyeOff } from 'lucide-react';

// Role → route mapping
const ROLE_ROUTES = {
  admin: '/dashboard',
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
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    clearError();
    try {
      const data = await login(phone, password);
      const role = data?.user?.role || 'admin';
      navigate(ROLE_ROUTES[role] || '/dashboard', { replace: true });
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
    <div className="min-h-screen flex">
      {/* Left side — Dark branding panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-surface-900 relative overflow-hidden flex-col justify-between p-12">
        {/* Decorative circles */}
        <div className="absolute top-20 left-10 w-64 h-64 border border-primary-500/20 rounded-full opacity-40" />
        <div className="absolute bottom-32 right-10 w-80 h-80 border border-primary-500/15 rounded-full opacity-30" />
        <div className="absolute top-1/2 left-1/3 w-48 h-48 border border-primary-500/10 rounded-full opacity-20" />

        {/* Top: Logo */}
        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary-600 rounded-xl flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-white font-display">{t('app.name')}</span>
          </div>
        </div>

        {/* Center: Hero text */}
        <div className="relative z-10 flex-1 flex flex-col justify-center">
          <span className="inline-flex items-center gap-2 bg-primary-500/15 text-primary-300 text-xs font-semibold px-3 py-1.5 rounded-full w-fit mb-6 border border-primary-500/20">
            <span className="w-1.5 h-1.5 bg-primary-400 rounded-full" />
            {t('login.badge')}
          </span>
          <h1 className="text-4xl font-bold text-white leading-tight mb-4 font-display">
            {t('login.hero_title_1')}<br />
            <span className="text-primary-400">{t('login.hero_title_2')}</span>
          </h1>
          <p className="text-surface-400 text-base max-w-md leading-relaxed">
            {t('login.hero_subtitle')}
          </p>

          {/* Feature tags */}
          <div className="flex flex-wrap gap-2 mt-8">
            {t('login.feature_tags', { returnObjects: true }).map((tag) => (
              <span key={tag} className="text-xs text-surface-300 bg-surface-800/50 px-3 py-1.5 rounded-full border border-surface-700">
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Bottom: Stats */}
        <div className="relative z-10 flex gap-8">
          {[
            { value: '2,400+', key: 'stat_patients' },
            { value: '98%', key: 'stat_satisfaction' },
            { value: '15 min', key: 'stat_setup' },
          ].map((stat) => (
            <div key={stat.key}>
              <p className="text-2xl font-bold text-white">{stat.value}</p>
              <p className="text-xs text-surface-400 mt-1">{t(`login.${stat.key}`)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Right side — Login form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12 bg-white relative">
        {/* Language toggle — top-end corner */}
        <div className="absolute top-4 end-4">
          <LanguageToggle />
        </div>

        <div className="w-full max-w-md">
          {/* Mobile logo (shown on small screens) */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-14 h-14 mx-auto mb-3 bg-primary-600 rounded-2xl flex items-center justify-center">
              <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
          </div>

          {/* Welcome text */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-surface-900 font-display">{t('login.welcome')}</h2>
            <p className="text-surface-500 mt-1 text-sm">{t('login.welcome_sub')}</p>
          </div>

          {/* Error alert */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm" role="alert">
              {t(getErrorKey(error))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" noValidate>
            {/* Phone number */}
            <div>
              <label htmlFor="login-phone" className="block text-xs font-bold text-surface-500 uppercase tracking-wider mb-2">
                {t('auth.phone')}
              </label>
              <input
                id="login-phone"
                type="tel"
                placeholder={t('auth.phonePlaceholder')}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                required
                dir="ltr"
                autoComplete="tel"
                inputMode="numeric"
                className="w-full px-4 py-3 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors bg-surface-50/50"
              />
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label htmlFor="login-password" className="text-xs font-bold text-surface-500 uppercase tracking-wider">
                  {t('auth.password')}
                </label>
                <button type="button" className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                  {t('login.forgot_password')}
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  placeholder={t('auth.password')}
                  className="w-full px-4 py-3 border border-surface-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-colors bg-surface-50/50 pe-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute end-3 top-1/2 -translate-y-1/2 text-surface-400 hover:text-surface-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Keep me signed in */}
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={keepSignedIn}
                onChange={(e) => setKeepSignedIn(e.target.checked)}
                className="w-4 h-4 rounded border-surface-300 text-primary-600 focus:ring-primary-500"
              />
              <span className="text-sm text-surface-600">{t('login.keep_signed_in')}</span>
            </label>

            {/* Submit */}
            <Button
              id="login-submit"
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              disabled={!phone || !password}
              className="w-full rounded-xl"
            >
              {t('login.submit')}
            </Button>
          </form>

          {/* Footer */}
          <p className="text-center text-xs text-surface-500 mt-8">
            {t('login.footer_security')}{' '}
            <button type="button" className="text-primary-600 hover:text-primary-700 font-medium">{t('login.footer_privacy')}</button>
          </p>
        </div>
      </div>
    </div>
  );
}
