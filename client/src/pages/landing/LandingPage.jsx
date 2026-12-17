import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../../hooks/useAuth';
import LanguageToggle from '../../components/atoms/LanguageToggle';
import {
  Users, FileText, Calendar, DollarSign, Building2, ShieldCheck,
  ArrowRight, CheckCircle2, Star, Activity, ChevronRight
} from 'lucide-react';

const FEATURES_KEYS = ['patient_management', 'clinical_notes', 'smart_scheduling', 'revenue_tracking', 'corporate_billing', 'access_control'];
const FEATURES_ICONS = [Users, FileText, Calendar, DollarSign, Building2, ShieldCheck];

// Real physiotherapy photos from Unsplash
const FEATURES_IMAGES = [
  'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=640&h=400&fit=crop&q=80', // Patient management - therapy session
  'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=640&h=400&fit=crop&q=80', // Clinical notes - doctor with tablet
  'https://images.unsplash.com/photo-1519494026892-80bbd2d6fd0d?w=640&h=400&fit=crop&q=80', // Scheduling - clinic waiting room
  'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=640&h=400&fit=crop&q=80', // Revenue - business analytics
  'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=640&h=400&fit=crop&q=80', // Corporate billing - healthcare admin
  'https://images.unsplash.com/photo-1584982751601-97dcc096659c?w=640&h=400&fit=crop&q=80', // Access control - secure clinic
];

const STEPS_KEYS = ['create', 'invite', 'import', 'manage'];

const TESTIMONIALS_KEYS = ['sara', 'ahmed', 'hani'];

const PRICING_KEYS = ['starter', 'professional', 'enterprise'];

// Fictional clinic logos as simple SVG monograms
function ClinicLogo({ name, color }) {
  const initial = name.charAt(0);
  return (
    <div className="flex items-center gap-2.5 opacity-50 hover:opacity-80 transition-opacity">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${color}`}>
        {initial}
      </div>
      <span className="text-sm font-medium text-surface-500 hidden sm:block">{name}</span>
    </div>
  );
}

export default function LandingPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    if (isAuthenticated && user) {
      const ROLE_ROUTES = { admin: '/dashboard', receptionist: '/checkins', physio: '/physio', patient: '/portal' };
      navigate(ROLE_ROUTES[user.role] || '/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setDarkMode(mq.matches);
    const handler = (e) => setDarkMode(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  if (isAuthenticated) return null;

  return (
    <div className={`min-h-screen ${darkMode ? 'bg-surface-950 text-surface-100' : 'bg-surface-50 text-surface-900'}`}>
      {/* Navigation - single line, h-16 (64px < 80px cap) */}
      <header className={`fixed top-0 left-0 right-0 z-50 backdrop-blur-md border-b ${darkMode ? 'bg-surface-950/80 border-surface-800' : 'bg-surface-50/90 border-surface-200'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
                <Activity className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold font-display">{t('app.name')}</span>
            </div>
            <nav className="hidden md:flex items-center gap-8">
              {['features', 'solutions', 'pricing', 'about'].map(key => (
                <a key={key} href={`#${key}`} className={`text-sm font-medium transition-colors ${darkMode ? 'text-surface-400 hover:text-surface-100' : 'text-surface-600 hover:text-surface-900'}`}>
                  {t(`landing.nav.${key}`)}
                </a>
              ))}
            </nav>
            <div className="flex items-center gap-3">
              <LanguageToggle />
              <button onClick={() => navigate('/login')} className={`text-sm font-medium px-3 py-2 ${darkMode ? 'text-surface-300 hover:text-surface-100' : 'text-surface-700 hover:text-surface-900'}`}>
                {t('landing.nav.signin')}
              </button>
              <button onClick={() => navigate('/login')} className="bg-primary-600 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors">
                {t('landing.nav.get_started')}
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero - Asymmetric Split with real image */}
      <section className="min-h-[85vh] flex items-center pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto w-full">
          <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            <div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-[1.08] mb-6 font-display tracking-tight">
                {t('landing.hero.title')}
              </h1>
              <p className={`text-lg leading-relaxed mb-8 max-w-lg ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                {t('landing.hero.subtitle')}
              </p>
              <div className="flex flex-wrap gap-3">
                <button onClick={() => navigate('/login')} className="bg-primary-600 text-white font-medium px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2">
                  {t('landing.hero.cta_primary')} <ArrowRight className="w-4 h-4" />
                </button>
                <button className={`border font-medium px-6 py-3 rounded-lg transition-colors ${darkMode ? 'border-surface-700 text-surface-300 hover:bg-surface-800' : 'border-surface-300 text-surface-700 hover:bg-surface-100'}`}>
                  {t('landing.hero.cta_secondary')}
                </button>
              </div>
            </div>
            {/* Hero Visual - Real physiotherapy photography */}
            <div className="hidden lg:block">
              <div className="relative rounded-2xl overflow-hidden aspect-[4/3]">
                <img
                  src="https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&h=600&fit=crop&q=80"
                  alt="Physiotherapist guiding patient through rehabilitation exercises"
                  className="w-full h-full object-cover"
                  loading="eager"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-950/40 to-transparent" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trusted by - Logo wall UNDER hero, not inside it */}
      <section className={`py-12 px-4 sm:px-6 lg:px-8 border-t ${darkMode ? 'border-surface-800' : 'border-surface-100'}`}>
        <div className="max-w-7xl mx-auto">
          <p className={`text-center text-sm font-medium mb-8 ${darkMode ? 'text-surface-400' : 'text-surface-500'}`}>
            {t('landing.trusted_by')}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
            <ClinicLogo name="Cairo Rehab" color="bg-primary-100 text-primary-700" />
            <ClinicLogo name="Nile Physio" color="bg-indigo-100 text-indigo-700" />
            <ClinicLogo name="Delta Medical" color="bg-amber-100 text-amber-700" />
            <ClinicLogo name="Alex Care" color="bg-rose-100 text-rose-700" />
            <ClinicLogo name="Sinai Health" color="bg-slate-100 text-slate-700" />
          </div>
        </div>
      </section>

      {/* Features - 2-column zigzag layout (different layout family from hero) */}
      <section id="features" className={`py-20 px-4 sm:px-6 lg:px-8 ${darkMode ? 'bg-surface-900' : 'bg-surface-100'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4 font-display">{t('landing.features.title')}</h2>
            <p className={`max-w-2xl mx-auto ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
              {t('landing.features.subtitle')}
            </p>
          </div>
          {/* 2-column zigzag: alternating layout, NOT 3-column grid */}
          <div className="space-y-16">
            {FEATURES_KEYS.map((key, i) => {
              const Icon = FEATURES_ICONS[i];
              const isReversed = i % 2 !== 0;
              return (
                <div key={key} className={`grid lg:grid-cols-2 gap-8 lg:gap-12 items-center ${isReversed ? 'lg:direction-rtl' : ''}`}>
                  {/* Text side */}
                  <div className={isReversed ? 'lg:order-2' : ''}>
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${darkMode ? 'bg-primary-900/40' : 'bg-primary-50'}`}>
                        <Icon className={`w-5 h-5 ${darkMode ? 'text-primary-400' : 'text-primary-600'}`} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold mb-2 font-display">{t(`landing.features.items.${key}.title`)}</h3>
                        <p className={`text-base leading-relaxed ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                          {t(`landing.features.items.${key}.desc`)}
                        </p>
                      </div>
                    </div>
                  </div>
                  {/* Visual side - real physiotherapy image */}
                  <div className={isReversed ? 'lg:order-1' : ''}>
                    <div className={`rounded-2xl overflow-hidden aspect-[16/10] ${darkMode ? 'bg-surface-800' : 'bg-white'}`}>
                      <img
                        src={FEATURES_IMAGES[i]}
                        alt={t(`landing.features.items.${key}.title`)}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works - Horizontal numbered steps (different layout family) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4 font-display">{t('landing.steps.title')}</h2>
            <p className={darkMode ? 'text-surface-400' : 'text-surface-600'}>{t('landing.steps.subtitle')}</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8">
            {STEPS_KEYS.map((key, i) => (
              <div key={key} className="text-center relative">
                <div className="w-12 h-12 bg-primary-600 text-white rounded-full flex items-center justify-center text-lg font-bold mx-auto mb-4">
                  {String(i + 1).padStart(2, '0')}
                </div>
                <h3 className="font-bold mb-2 font-display">{t(`landing.steps.items.${key}.title`)}</h3>
                <p className={`text-sm leading-relaxed ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>{t(`landing.steps.items.${key}.desc`)}</p>
                {/* Connector arrow (desktop only, not on last item) */}
                {i < STEPS_KEYS.length - 1 && (
                  <div className="hidden md:block absolute top-6 left-[calc(50%+2rem)] w-[calc(100%-4rem)]">
                    <ChevronRight className={`w-5 h-5 mx-auto ${darkMode ? 'text-surface-700' : 'text-surface-300'}`} />
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats Banner (different layout family - full-width colored) */}
      <section className="py-16 bg-primary-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {[
              { value: '2,400+', key: 'patients' },
              { value: '98%', key: 'satisfaction' },
              { value: '40+', key: 'centers' },
              { value: '< 2 min', key: 'checkin' },
            ].map((stat) => (
              <div key={stat.key} className="text-center">
                <p className="text-3xl sm:text-4xl font-bold text-white mb-1">{stat.value}</p>
                <p className="text-sm font-medium text-primary-100">{t(`landing.stats.${stat.key}`)}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials - Featured quote + smaller quotes layout (different from 3-column grid) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4 font-display">{t('landing.testimonials.title')}</h2>
          </div>
          {/* Featured testimonial (large) + 2 smaller ones */}
          <div className="grid lg:grid-cols-5 gap-6">
            {/* Featured quote - spans 3 columns */}
            <div className={`lg:col-span-3 p-8 rounded-2xl border ${darkMode ? 'bg-surface-800 border-surface-700' : 'bg-white border-surface-200'}`}>
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="w-5 h-5 fill-amber-400 text-amber-400" />
                ))}
              </div>
              <p className={`text-lg leading-relaxed mb-6 ${darkMode ? 'text-surface-200' : 'text-surface-800'}`}>
                &ldquo;{t(`landing.testimonials.items.sara.text`)}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-sm ${darkMode ? 'bg-primary-900/40 text-primary-300' : 'bg-primary-100 text-primary-700'}`}>
                  {t('landing.testimonials.items.sara.name').charAt(0)}
                </div>
                <div>
                  <p className="text-sm font-semibold">{t('landing.testimonials.items.sara.name')}</p>
                  <p className={`text-xs ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>{t('landing.testimonials.items.sara.role')}</p>
                </div>
              </div>
            </div>
            {/* Smaller quotes - stack vertically, spans 2 columns */}
            <div className="lg:col-span-2 space-y-6">
              {['ahmed', 'hani'].map((key) => (
                <div key={key} className={`p-6 rounded-2xl border ${darkMode ? 'bg-surface-800 border-surface-700' : 'bg-white border-surface-200'}`}>
                  <div className="flex gap-1 mb-3">
                    {[...Array(5)].map((_, j) => (
                      <Star key={j} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    ))}
                  </div>
                  <p className={`text-sm leading-relaxed mb-4 ${darkMode ? 'text-surface-300' : 'text-surface-700'}`}>
                    &ldquo;{t(`landing.testimonials.items.${key}.text`)}&rdquo;
                  </p>
                  <div className="flex items-center gap-2">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${darkMode ? 'bg-primary-900/40 text-primary-300' : 'bg-primary-100 text-primary-700'}`}>
                      {t(`landing.testimonials.items.${key}.name`).charAt(0)}
                    </div>
                    <div>
                      <p className="text-xs font-semibold">{t(`landing.testimonials.items.${key}.name`)}</p>
                      <p className={`text-xs ${darkMode ? 'text-surface-400' : 'text-surface-500'}`}>{t(`landing.testimonials.items.${key}.role`)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Pricing - 3 columns with featured plan emphasis (different from testimonials layout) */}
      <section id="pricing" className={`py-20 px-4 sm:px-6 lg:px-8 ${darkMode ? 'bg-surface-900' : 'bg-surface-100'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold mb-4 font-display">{t('landing.pricing.title')}</h2>
            <p className={darkMode ? 'text-surface-400' : 'text-surface-600'}>{t('landing.pricing.subtitle')}</p>
          </div>
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {PRICING_KEYS.map((key) => {
              const isPopular = key === 'professional';
              const prices = { starter: '299', professional: '799', enterprise: 'Custom' };
              return (
                <div key={key} className={`rounded-2xl border-2 p-8 ${isPopular ? 'border-primary-500 shadow-lg relative' : darkMode ? 'bg-surface-800 border-surface-700' : 'bg-white border-surface-200'}`}>
                  {isPopular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-primary-600 text-white text-xs font-bold px-4 py-1 rounded-full">
                      {t('landing.pricing.popular')}
                    </span>
                  )}
                  <h3 className="font-bold text-lg font-display">{t(`landing.pricing.plans.${key}.name`)}</h3>
                  <p className={`text-sm mt-1 mb-6 ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>{t(`landing.pricing.plans.${key}.desc`)}</p>
                  <div className="mb-6">
                    {prices[key] !== 'Custom' ? (
                      <div className="flex items-baseline gap-1">
                        <span className={`text-xs font-medium ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>{t('landing.pricing.currency')}</span>
                        <span className="text-4xl font-bold">{prices[key]}</span>
                        <span className={`text-sm ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>{t('landing.pricing.period')}</span>
                      </div>
                    ) : (
                      <span className="text-4xl font-bold">{prices[key]}</span>
                    )}
                  </div>
                  <ul className="space-y-3 mb-8">
                    {t(`landing.pricing.plans.${key}.features`, { returnObjects: true }).map((f, j) => (
                      <li key={j} className="flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-primary-500 shrink-0" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <button
                    onClick={() => navigate('/login')}
                    className={`w-full py-3 rounded-lg font-medium text-sm transition-colors ${
                      isPopular
                        ? 'bg-primary-600 text-white hover:bg-primary-700'
                        : darkMode
                          ? 'border border-surface-600 text-surface-200 hover:bg-surface-700'
                          : 'border border-surface-300 text-surface-700 hover:bg-surface-100'
                    }`}
                  >
                    {t(`landing.pricing.plans.${key}.cta`)}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CTA (different layout family - centered text, no cards) */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-4 font-display">{t('landing.cta.title')}</h2>
          <p className={`mb-8 ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
            {t('landing.cta.subtitle')}
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <button onClick={() => navigate('/login')} className="bg-primary-600 text-white font-medium px-6 py-3 rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2">
              {t('landing.cta.primary')} <ArrowRight className="w-4 h-4" />
            </button>
            <button className={`border font-medium px-6 py-3 rounded-lg transition-colors ${darkMode ? 'border-surface-600 text-surface-300 hover:bg-surface-800' : 'border-surface-300 text-surface-700 hover:bg-surface-100'}`}>
              {t('landing.cta.secondary')}
            </button>
          </div>
          <p className={`text-xs mt-4 ${darkMode ? 'text-surface-400' : 'text-surface-500'}`}>{t('landing.cta.disclaimer')}</p>
        </div>
      </section>

      {/* Footer (different layout family - 4-column info grid) */}
      <footer className={`border-t py-12 px-4 sm:px-6 lg:px-8 ${darkMode ? 'border-surface-800' : 'border-surface-200'}`}>
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-primary-600 rounded-lg flex items-center justify-center">
                  <Activity className="w-4 h-4 text-white" />
                </div>
                <span className="font-bold font-display">{t('app.name')}</span>
              </div>
              <p className={`text-xs leading-relaxed ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                {t('landing.footer.tagline')}
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-3">{t('landing.footer.product')}</h3>
              <ul className={`space-y-2 text-sm ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                {t('landing.footer.product_links', { returnObjects: true }).map((item) => (
                  <li key={item}><a href="#" className={`hover:${darkMode ? 'text-surface-100' : 'text-surface-900'}`}>{item}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-3">{t('landing.footer.company')}</h3>
              <ul className={`space-y-2 text-sm ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                {t('landing.footer.company_links', { returnObjects: true }).map((item) => (
                  <li key={item}><a href="#" className={`hover:${darkMode ? 'text-surface-100' : 'text-surface-900'}`}>{item}</a></li>
                ))}
              </ul>
            </div>
            <div>
              <h3 className="font-semibold text-sm mb-3">{t('landing.footer.support')}</h3>
              <ul className={`space-y-2 text-sm ${darkMode ? 'text-surface-400' : 'text-surface-600'}`}>
                {t('landing.footer.support_links', { returnObjects: true }).map((item) => (
                  <li key={item}><a href="#" className={`hover:${darkMode ? 'text-surface-100' : 'text-surface-900'}`}>{item}</a></li>
                ))}
              </ul>
            </div>
          </div>
          <div className={`border-t pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 ${darkMode ? 'border-surface-800' : 'border-surface-200'}`}>
            <p className={`text-xs ${darkMode ? 'text-surface-400' : 'text-surface-500'}`}>{t('landing.footer.copyright')}</p>
            <p className={`text-xs ${darkMode ? 'text-surface-400' : 'text-surface-500'}`}>{t('landing.footer.built_for')}</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
