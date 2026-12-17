import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, LogOut, TrendingUp, WifiOff, KeyRound, Menu, X as XIcon, ChevronDown, LayoutDashboard, Users, UserCheck, Building2, ClipboardList } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/auth/LoginPage';
import LandingPage from './pages/landing/LandingPage';
import LanguageToggle from './components/atoms/LanguageToggle';
import AlertBadge from './components/atoms/AlertBadge';
import AlertContainer from './components/organisms/AlertContainer';
import AlertPopover from './components/organisms/AlertPopover';
import ChangePasswordModal from './components/atoms/ChangePasswordModal';
import { markAlertsRead } from './store/slices/alertSlice';
import PatientsListPage from './pages/patients/PatientsListPage';
import PatientRegistrationPage from './pages/patients/PatientRegistrationPage';
import PatientProfilePage from './pages/patients/PatientProfilePage';
import CompaniesPage from './pages/companies/CompaniesPage';
import CheckinPage from './pages/checkins/CheckinPage';
import QueuePage from './pages/checkins/QueuePage';
import CheckinHistoryPage from './pages/checkins/CheckinHistoryPage';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import PhysioDashboard from './pages/dashboard/PhysioDashboard';
import ReceptionistDashboard from './pages/dashboard/ReceptionistDashboard';
import StaffManagementPage from './pages/admin/StaffManagementPage';
import PatientPortal from './pages/portal/PatientPortal';

function ProtectedRoute({ children, allowedRoles }) {
  const { isAuthenticated, user } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (allowedRoles?.length && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }
  return children;
}

function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  useEffect(() => {
    const setOnline = () => setIsOnline(true);
    const setOffline = () => setIsOnline(false);
    window.addEventListener('online', setOnline);
    window.addEventListener('offline', setOffline);
    return () => {
      window.removeEventListener('online', setOnline);
      window.removeEventListener('offline', setOffline);
    };
  }, []);

  return isOnline;
}

function SocketManager() {
  const { isAuthenticated } = useAuth();
  const dispatch = useDispatch();

  useEffect(() => {
    if (isAuthenticated) {
      dispatch({ type: 'socket/connect' });
    } else {
      dispatch({ type: 'socket/disconnect' });
    }
  }, [isAuthenticated, dispatch]);

  return null;
}

/** User avatar dropdown — replaces standalone Key + Logout + user-info block */
function UserMenu({ user, onChangePw, onLogout, t }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const initials = user?.name?.charAt(0)?.toUpperCase() || '?';
  const roleLabel = t(`roles.${user?.role}`, user?.role);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
        aria-label={t('common.user_menu', 'User menu')}
        aria-expanded={open}
      >
        <div className="w-8 h-8 rounded-full bg-primary-600 text-white font-bold text-sm flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="hidden sm:flex flex-col items-start leading-none">
          <span className="text-xs font-semibold text-white max-w-[100px] truncate">{user?.name}</span>
          <span className="text-[10px] text-surface-400 uppercase tracking-wider mt-0.5">{roleLabel}</span>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-surface-400 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="absolute end-0 top-full mt-2 z-50 bg-white rounded-xl border border-surface-200 shadow-lg p-2 min-w-[180px]">
          <div className="px-3 py-2 border-b border-surface-100 mb-1">
            <p className="text-xs font-bold text-surface-900 truncate">{user?.name}</p>
            <p className="text-[10px] text-surface-400 uppercase tracking-wider">{roleLabel}</p>
          </div>
          <button
            type="button"
            onClick={() => { setOpen(false); onChangePw(); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-surface-700 hover:bg-surface-50 rounded-lg transition-colors"
          >
            <KeyRound className="w-4 h-4 text-surface-400" />
            {t('auth.change_pw.title', 'Change Password')}
          </button>
          <button
            type="button"
            onClick={() => { setOpen(false); onLogout(); }}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" />
            {t('nav.logout')}
          </button>
        </div>
      )}
    </div>
  );
}

// Layout wrapper for all protected pages
function DashboardLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const unreadCount = useSelector((state) => state.alerts.unreadCount);
  const isOnline = useOnlineStatus();

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isChangePwOpen, setIsChangePwOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const canViewAlerts = user?.role === 'admin' || user?.role === 'physio' || user?.role === 'receptionist';
  const dashboardPath = user?.role === 'physio' ? '/physio' : user?.role === 'receptionist' ? '/receptionist' : '/dashboard';

  const navItems = [
    { label: t('nav.dashboard', 'Dashboard'), path: dashboardPath, icon: LayoutDashboard, show: user?.role !== 'patient' },
    { label: t('nav.patients'), path: '/patients', icon: Users, show: ['admin', 'receptionist', 'physio'].includes(user?.role) },
    { label: t('nav.checkins'), path: '/checkins', icon: UserCheck, show: ['admin', 'receptionist'].includes(user?.role) },
    { label: t('nav.companies'), path: '/companies', icon: Building2, show: ['admin', 'receptionist'].includes(user?.role) },
    { label: t('nav.staff', 'Staff'), path: '/admin/staff', icon: ClipboardList, show: user?.role === 'admin' },
  ].filter(i => i.show);

  // Determine active nav item by longest matching path prefix
  const isActive = (path) => {
    if (path === '/dashboard' || path === '/physio' || path === '/receptionist') {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleMobileNav = (path) => {
    navigate(path);
    setMobileMenuOpen(false);
  };

  const handleNotificationsClick = () => {
    dispatch(markAlertsRead());
    setIsPopoverOpen(!isPopoverOpen);
  };

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Dark top bar */}
      <header className="bg-surface-900 sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3">
          {/* Brand */}
          <div className="flex items-center gap-2 cursor-pointer shrink-0" onClick={() => navigate('/dashboard')}>
            <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <span className="text-lg font-bold text-white hidden sm:block">{t('app.name')}</span>
          </div>

          {/* Desktop nav — pill style */}
          <nav className="hidden md:flex items-center gap-1">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => navigate(item.path)}
                  className={[
                    'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all',
                    isActive(item.path)
                      ? 'bg-primary-600 text-white shadow-sm'
                      : 'text-surface-400 hover:text-white hover:bg-white/10',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right side controls */}
          <div className="flex items-center gap-2 relative">
            {!isOnline && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-semibold text-amber-400 border border-amber-500/30">
                <WifiOff className="h-3.5 w-3.5" />
                {t('common.offline', 'Offline')}
              </span>
            )}

            {/* Date */}
            <span className="hidden lg:inline-flex items-center gap-1 text-xs text-surface-400 px-2">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
            </span>

            <LanguageToggle variant="dark" />

            {canViewAlerts && (
              <>
                <button
                  type="button"
                  onClick={handleNotificationsClick}
                  className="relative p-2 text-surface-400 hover:text-white hover:bg-white/10 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
                  aria-label={t('alerts.notifications', 'Notifications')}
                >
                  <Bell className="w-5 h-5" />
                  <AlertBadge count={unreadCount} />
                </button>
                <AlertPopover isOpen={isPopoverOpen} onClose={() => setIsPopoverOpen(false)} />
              </>
            )}

            {user && (
              <UserMenu
                user={user}
                onChangePw={() => setIsChangePwOpen(true)}
                onLogout={logout}
                t={t}
              />
            )}

            {/* Mobile hamburger */}
            <button
              type="button"
              className="md:hidden p-2 text-surface-400 hover:text-white transition-colors"
              onClick={() => setMobileMenuOpen(o => !o)}
              aria-label={t('nav.menu', 'Menu')}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <XIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu */}
        <div
          className={[
            'md:hidden overflow-hidden transition-all duration-300 ease-in-out',
            mobileMenuOpen ? 'max-h-96 border-t border-surface-700' : 'max-h-0',
          ].join(' ')}
        >
          <nav className="bg-surface-800 px-4 py-3 space-y-0.5">
            {navItems.map(item => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  onClick={() => handleMobileNav(item.path)}
                  className={[
                    'flex w-full text-start items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors',
                    isActive(item.path)
                      ? 'bg-primary-500/20 text-primary-400 font-semibold'
                      : 'text-surface-300 hover:text-white hover:bg-white/5',
                  ].join(' ')}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
            {!isOnline && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-amber-400">
                <WifiOff className="h-3.5 w-3.5" />
                {t('common.offline', 'Offline')}
              </div>
            )}
          </nav>
        </div>
      </header>

      <main>
        <Outlet />
      </main>
      <AlertContainer />
      <ChangePasswordModal isOpen={isChangePwOpen} onClose={() => setIsChangePwOpen(false)} />
    </div>
  );
}

function DashboardSwitcher() {
  const { t } = useTranslation();
  const { user } = useAuth();

  if (user?.role === 'patient') return <Navigate to="/portal" replace />;
  if (user?.role === 'physio') return <Navigate to="/physio" replace />;
  if (user?.role === 'admin') return <AdminDashboard />;
  if (user?.role === 'receptionist') return <Navigate to="/receptionist" replace />;

  return (
    <div className="p-12 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mb-4">
        <TrendingUp className="w-8 h-8 text-primary-600" />
      </div>
      <h2 className="text-xl font-bold text-surface-900">{t('common.welcome', 'Welcome')}, {user?.name}</h2>
      <p className="text-surface-500 mt-2">{t('common.select_action', 'Please use the navigation bar above to get started.')}</p>
    </div>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-6">
      <div className="text-center max-w-sm">
        <p className="text-sm font-bold text-primary-600 mb-2">404</p>
        <h1 className="text-2xl font-bold text-surface-900">{t('common.not_found', 'Page not found')}</h1>
        <p className="mt-2 text-sm text-surface-500">{t('common.not_found_hint', 'The page you requested is not available for your role or does not exist.')}</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <SocketManager />
      <Routes>
        {/* Public routes */}
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />

        {/* Protected dashboard routes */}
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardSwitcher />} />
          <Route path="physio" element={<ProtectedRoute allowedRoles={['physio', 'admin']}><PhysioDashboard /></ProtectedRoute>} />
          <Route path="receptionist" element={<ProtectedRoute allowedRoles={['receptionist', 'admin']}><ReceptionistDashboard /></ProtectedRoute>} />
          <Route path="portal" element={<ProtectedRoute allowedRoles={['patient']}><PatientPortal /></ProtectedRoute>} />
          <Route path="patients" element={<ProtectedRoute allowedRoles={['admin', 'receptionist', 'physio']}><PatientsListPage /></ProtectedRoute>} />
          <Route path="patients/new" element={<ProtectedRoute allowedRoles={['admin', 'receptionist']}><PatientRegistrationPage /></ProtectedRoute>} />
          <Route path="patients/:id" element={<ProtectedRoute allowedRoles={['admin', 'receptionist', 'physio']}><PatientProfilePage /></ProtectedRoute>} />
          <Route path="companies" element={<ProtectedRoute allowedRoles={['admin', 'receptionist']}><CompaniesPage /></ProtectedRoute>} />
          <Route path="checkins" element={<ProtectedRoute allowedRoles={['admin', 'receptionist']}><CheckinPage /></ProtectedRoute>} />
          <Route path="checkins/history" element={<ProtectedRoute allowedRoles={['admin', 'receptionist', 'physio']}><CheckinHistoryPage /></ProtectedRoute>} />
          <Route path="checkins/queue" element={<ProtectedRoute allowedRoles={['admin', 'receptionist']}><QueuePage /></ProtectedRoute>} />
          <Route path="admin/staff" element={<ProtectedRoute allowedRoles={['admin']}><StaffManagementPage /></ProtectedRoute>} />
        </Route>

        {/* Legacy routes — redirect to /dashboard */}
        <Route path="/physio" element={<Navigate to="/dashboard/physio" replace />} />
        <Route path="/receptionist" element={<Navigate to="/dashboard/receptionist" replace />} />
        <Route path="/portal" element={<Navigate to="/dashboard/portal" replace />} />
        <Route path="/patients" element={<Navigate to="/dashboard/patients" replace />} />
        <Route path="/patients/new" element={<Navigate to="/dashboard/patients/new" replace />} />
        <Route path="/patients/:id" element={<Navigate to="/dashboard/patients/:id" replace />} />
        <Route path="/companies" element={<Navigate to="/dashboard/companies" replace />} />
        <Route path="/checkins" element={<Navigate to="/dashboard/checkins" replace />} />
        <Route path="/checkins/history" element={<Navigate to="/dashboard/checkins/history" replace />} />
        <Route path="/checkins/queue" element={<Navigate to="/dashboard/checkins/queue" replace />} />
        <Route path="/admin/staff" element={<Navigate to="/dashboard/admin/staff" replace />} />

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
