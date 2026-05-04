import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import LanguageToggle from '../../components/atoms/LanguageToggle';
import { Shield, Users, Stethoscope, User, CheckCircle, Clock, Loader2, AlertCircle } from 'lucide-react';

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

  // Demo phone numbers for role hints (optional - can be removed in production)
  const getDemoPhone = (role) => {
    // In production, this would be removed or disabled
    const demoPhones = {
      admin: '01000000001',
      receptionist: '01000000002',
      physio: '01000000003',
      patient: '01000000004',
    };
    return demoPhones[role] || '';
  };

  const handleRoleClick = (role) => {
    const demoPhone = getDemoPhone(role);
    if (demoPhone) {
      setPhone(demoPhone);
      setPassword('password123'); // Demo password
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left: Visual side - Hidden on mobile, visible on lg screens */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary-600 to-primary-800 relative overflow-hidden">
        {/* Decorative pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-20 left-20 w-64 h-64 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-20 right-20 w-96 h-96 bg-white rounded-full blur-3xl" />
        </div>

        <div className="relative z-10 p-12 flex flex-col justify-between text-white h-full">
          {/* Top section */}
          <div>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center">
                <svg
                  className="w-7 h-7 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
              </div>
              <div>
                <h1 className="text-3xl font-bold">{t('app.name')}</h1>
                <p className="text-white/80">{t('app.tagline')}</p>
              </div>
            </div>

            <p className="text-xl text-white/90 mt-8 leading-relaxed">
              {t('landing.hero_subtitle', 'Modern physical therapy management system for clinics in Egypt. Streamline patient care, track sessions, and manage your practice efficiently.')}
            </p>
          </div>

          {/* Trust signals */}
          <div className="space-y-4">
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur px-4 py-3 rounded-xl">
              <CheckCircle className="w-6 h-6 text-emerald-300" />
              <span className="font-medium">{t('landing.trust_1', 'Trusted by 500+ patients')}</span>
            </div>
            <div className="flex items-center gap-3 bg-white/10 backdrop-blur px-4 py-3 rounded-xl">
              <Clock className="w-6 h-6 text-emerald-300" />
              <span className="font-medium">{t('landing.trust_2', 'Operating since 2015')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: Login form side */}
      <div className="flex-1 flex items-center justify-center p-8 bg-surface-50 relative">
        {/* Language toggle - top-right */}
        <div className="absolute top-6 end-6">
          <LanguageToggle />
        </div>

        <div className="w-full max-w-md">
          {/* Mobile brand - visible only on small screens */}
          <div className="lg:hidden text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 bg-primary-600 rounded-2xl flex items-center justify-center">
              <svg
                className="w-8 h-8 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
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
          <div className="bg-white rounded-2xl shadow-sm border border-surface-200 p-8 relative overflow-hidden">
            {/* Loading overlay */}
            {loading && (
              <div className="absolute inset-0 bg-white/90 flex items-center justify-center z-10">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-primary-600 animate-spin mx-auto mb-3" />
                  <p className="text-sm text-surface-600">{t('common.loading')}</p>
                </div>
              </div>
            )}

            <h2 className="text-2xl font-bold text-surface-900 mb-2">
              {t('auth.login')}
            </h2>
            <p className="text-surface-500 mb-6 text-sm">
              {t('auth.login_subtitle', 'Sign in to access your dashboard')}
            </p>

            {/* Error alert with shake animation */}
            {error && (
              <div
                className={`mb-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm flex items-start gap-3 animate-shake`}
                role="alert"
              >
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{t('auth.error_title', 'Login Failed')}</p>
                  <p className="mt-1">{t(getErrorKey(error))}</p>
                </div>
              </div>
            )}

            {/* Role-based quick login hints */}
            <div className="mb-6">
              <p className="text-xs font-semibold text-surface-400 uppercase tracking-wider mb-3">
                {t('auth.select_role', 'Quick Access')}
              </p>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { role: 'admin', label: 'Admin', icon: Shield },
                  { role: 'receptionist', label: 'Reception', icon: Users },
                  { role: 'physio', label: 'Physiotherapist', icon: Stethoscope },
                  { role: 'patient', label: 'Patient', icon: User },
                ].map((r) => (
                  <button
                    key={r.role}
                    type="button"
                    onClick={() => handleRoleClick(r.role)}
                    className="p-3 rounded-xl border border-surface-200 hover:border-primary-300 hover:bg-primary-50 transition-all duration-200 text-sm flex items-center gap-2 group"
                  >
                    <r.icon className="w-5 h-5 text-surface-400 group-hover:text-primary-600 transition-colors" />
                    <span className="font-medium text-surface-600 group-hover:text-primary-700">{t(`roles.${r.role}`)}</span>
                  </button>
                ))}
              </div>
            </div>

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
                className="w-full mt-2 transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                {t('auth.loginButton')}
              </Button>
            </form>

            {/* Footer links */}
            <div className="mt-6 pt-6 border-t border-surface-100 text-center space-y-2">
              <button className="text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors">
                {t('auth.forgot_password', 'Forgot password?')}
              </button>
              <p className="text-xs text-surface-400">
                {t('auth.contact_admin', 'Contact clinic administrator for assistance')}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
