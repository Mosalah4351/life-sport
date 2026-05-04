import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, LogOut, TrendingUp, WifiOff, KeyRound, Menu, X as XIcon, ChevronDown, LayoutDashboard, Users, ScanLine, Building2, User } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/auth/LoginPage';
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
        className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-surface-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
        aria-label={t('common.user_menu', 'User menu')}
        aria-expanded={open}
      >
        <div className="w-8 h-8 rounded-full bg-primary-100 text-primary-700 font-bold text-sm flex items-center justify-center shrink-0">
          {initials}
        </div>
        <div className="hidden sm:flex flex-col items-start leading-none">
          <span className="text-xs font-semibold text-surface-900 max-w-[100px] truncate">{user?.name}</span>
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
  const dashboardPath = user?.role === 'physio' ? '/physio' : user?.role === 'receptionist' ? '/receptionist' : '/';

  const navItems = [
    { label: t('nav.dashboard', 'Dashboard'), path: dashboardPath, show: user?.role !== 'patient', icon: LayoutDashboard },
    { label: t('nav.patients'), path: '/patients', show: ['admin', 'receptionist', 'physio'].includes(user?.role), icon: Users },
    { label: t('nav.checkins'), path: '/checkins', show: ['admin', 'receptionist'].includes(user?.role), icon: ScanLine },
    { label: t('nav.companies'), path: '/companies', show: ['admin', 'receptionist'].includes(user?.role), icon: Building2 },
    { label: t('nav.staff', 'Staff'), path: '/admin/staff', show: user?.role === 'admin', icon: User },
  ].filter(i => i.show);

  // Determine active nav item by longest matching path prefix
  const isActive = (path) => {
    if (path === '/' || path === '/physio' || path === '/receptionist') {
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
      {/* Top bar */}
      <header className="bg-white border-b border-surface-200 sticky top-0 z-40">
        <div className="flex items-center justify-between px-4 sm:px-6 py-3">
          {/* Brand */}
          <span
            className="text-lg font-bold text-primary-700 cursor-pointer shrink-0"
            onClick={() => navigate('/')}
          >
            {t('app.name')}
          </span>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-1 text-sm font-medium">
            {navItems.map(item => (
              <button
                key={item.path}
                onClick={() => navigate(item.path)}
                className={[
                  'px-3 py-1.5 rounded-lg transition-colors flex items-center gap-2',
                  isActive(item.path)
                    ? 'bg-primary-50 text-primary-700 font-semibold'
                    : 'text-surface-500 hover:text-primary-600 hover:bg-surface-50',
                ].join(' ')}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right side controls */}
          <div className="flex items-center gap-2 relative">
            {!isOnline && (
              <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
                <WifiOff className="h-3.5 w-3.5" />
                {t('common.offline', 'Offline')}
              </span>
            )}

            {canViewAlerts && (
              <>
                <button
                  type="button"
                  onClick={handleNotificationsClick}
                  className="relative p-2 text-surface-500 hover:text-surface-700 hover:bg-surface-100 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500"
                  aria-label={t('alerts.notifications', 'Notifications')}
                >
                  <Bell className="w-5 h-5" />
                  <AlertBadge count={unreadCount} />
                </button>
                <AlertPopover isOpen={isPopoverOpen} onClose={() => setIsPopoverOpen(false)} />
              </>
            )}

            <LanguageToggle />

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
              className="md:hidden p-2 text-surface-500 hover:text-surface-700 transition-colors"
              onClick={() => setMobileMenuOpen(o => !o)}
              aria-label={t('nav.menu', 'Menu')}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <XIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile slide-down menu — CSS height transition */}
        <div
          className={[
            'md:hidden overflow-hidden transition-all duration-300 ease-in-out',
            mobileMenuOpen ? 'max-h-96 border-t border-surface-200' : 'max-h-0',
          ].join(' ')}
        >
          <nav className="bg-white px-4 py-3 space-y-0.5">
            {navItems.map(item => (
              <button
                key={item.path}
                onClick={() => handleMobileNav(item.path)}
                className={[
                  'flex w-full text-start px-3 py-2.5 text-sm font-medium rounded-lg transition-colors items-center gap-3',
                  isActive(item.path)
                    ? 'bg-primary-50 text-primary-700 font-semibold'
                    : 'text-surface-700 hover:text-primary-600 hover:bg-surface-50',
                ].join(' ')}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
            {!isOnline && (
              <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-amber-700">
                <WifiOff className="h-3.5 w-3.5" />
                {t('common.offline', 'Offline')}
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="pb-20 md:pb-0">
        <Outlet />
      </main>

      {/* Mobile bottom navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-surface-200 z-40">
        <div className="flex justify-around py-2">
          {navItems.slice(0, 4).map(item => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className="flex flex-col items-center px-3 py-2 transition-colors"
            >
              <item.icon className={`w-6 h-6 ${isActive(item.path) ? 'text-primary-600' : 'text-surface-400'}`} />
              <span className={`text-[10px] mt-0.5 font-medium ${isActive(item.path) ? 'text-primary-600' : 'text-surface-500'}`}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </div>

      {canViewAlerts && <AlertContainer />}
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
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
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
          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
