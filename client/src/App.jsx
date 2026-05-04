import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, LogOut, TrendingUp, WifiOff, KeyRound, Menu, X as XIcon } from 'lucide-react';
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

// Layout wrapper for all protected pages
function DashboardLayout() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const unreadCount = useSelector((state) => state.alerts.unreadCount);
  const isOnline = useOnlineStatus();

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);
  const [isChangePwOpen, setIsChangePwOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const canViewAlerts = user?.role === 'admin' || user?.role === 'physio' || user?.role === 'receptionist';
  const dashboardPath = user?.role === 'physio' ? '/physio' : user?.role === 'receptionist' ? '/receptionist' : '/';

  const mobileNavItems = [
    { label: t('nav.dashboard', 'Dashboard'), path: dashboardPath, show: user?.role !== 'patient' },
    { label: t('nav.patients'), path: '/patients', show: ['admin', 'receptionist', 'physio'].includes(user?.role) },
    { label: t('nav.companies'), path: '/companies', show: ['admin', 'receptionist'].includes(user?.role) },
    { label: t('nav.checkins'), path: '/checkins', show: ['admin', 'receptionist'].includes(user?.role) },
    { label: t('nav.staff', 'Staff'), path: '/admin/staff', show: user?.role === 'admin' },
  ].filter(i => i.show);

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
      <header className="bg-white border-b border-surface-200">
        <div className="flex items-center justify-between px-6 py-3">
        <span className="text-lg font-bold text-primary-700 cursor-pointer" onClick={() => navigate('/')}>
          {t('app.name')}
        </span>
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-surface-600">
            {(user?.role === 'admin' || user?.role === 'receptionist' || user?.role === 'physio') && (
              <>
                <button onClick={() => navigate(dashboardPath)} className="hover:text-primary-600 transition-colors">{t('nav.dashboard', 'Dashboard')}</button>
                <button onClick={() => navigate('/patients')} className="hover:text-primary-600 transition-colors">{t('nav.patients')}</button>
                {(user?.role === 'admin' || user?.role === 'receptionist') && (
                  <button onClick={() => navigate('/companies')} className="hover:text-primary-600 transition-colors">{t('nav.companies')}</button>
                )}
                {(user?.role === 'admin' || user?.role === 'receptionist') && (
                  <button onClick={() => navigate('/checkins')} className="hover:text-primary-600 transition-colors">{t('nav.checkins')}</button>
                )}
                {user?.role === 'admin' && (
                  <button onClick={() => navigate('/admin/staff')} className="hover:text-primary-600 transition-colors">{t('nav.staff', 'Staff')}</button>
                )}
              </>
            )}
          </nav>
          <div className="flex items-center gap-3 border-s border-surface-200 ps-4 relative">
            {!isOnline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 border border-amber-200">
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
                
                <AlertPopover 
                  isOpen={isPopoverOpen} 
                  onClose={() => setIsPopoverOpen(false)} 
                />
              </>
            )}
            <LanguageToggle />
            {user && (
              <div className="flex flex-col items-end ps-4 border-s border-surface-200">
                <span className="text-xs font-bold text-surface-900">{t('common.welcome', 'Welcome')}, {user.name}</span>
                <span className="text-[10px] text-surface-500 uppercase tracking-widest">{t('common.role', 'Role')}: {t(`roles.${user.role}`, user.role)}</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setIsChangePwOpen(true)}
              className="p-2 text-surface-500 hover:text-primary-600 transition-colors"
              title={t('auth.change_pw.title', 'Change Password')}
            >
              <KeyRound className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={logout}
              className="p-2 text-surface-500 hover:text-red-600 transition-colors"
              title={t('nav.logout')}
            >
              <LogOut className="w-5 h-5" />
            </button>
            {/* Mobile hamburger */}
            <button
              type="button"
              className="md:hidden p-2 text-surface-500 hover:text-surface-700 transition-colors"
              onClick={() => setMobileMenuOpen(o => !o)}
              aria-label={t('nav.menu', 'Menu')}
            >
              {mobileMenuOpen ? <XIcon className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
        </div>
        {/* Mobile slide-down menu */}
        {mobileMenuOpen && (
          <nav className="md:hidden border-t border-surface-200 bg-white px-6 py-3 space-y-1">
            {mobileNavItems.map(item => (
              <button
                key={item.path}
                onClick={() => handleMobileNav(item.path)}
                className="block w-full text-start py-2.5 text-sm font-medium text-surface-700 hover:text-primary-600 transition-colors"
              >
                {item.label}
              </button>
            ))}
            <hr className="border-surface-100 my-2" />
            <button
              onClick={() => { setIsChangePwOpen(true); setMobileMenuOpen(false); }}
              className="block w-full text-start py-2.5 text-sm font-medium text-surface-700 hover:text-primary-600 transition-colors"
            >
              {t('auth.change_pw.title', 'Change Password')}
            </button>
            <button
              onClick={logout}
              className="block w-full text-start py-2.5 text-sm font-medium text-red-600 hover:text-red-700 transition-colors"
            >
              {t('nav.logout')}
            </button>
          </nav>
        )}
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
  
  if (user?.role === 'patient') {
    return <Navigate to="/portal" replace />;
  }
  
  if (user?.role === 'physio') {
    return <Navigate to="/physio" replace />;
  }
  
  if (user?.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user?.role === 'receptionist') {
    return <Navigate to="/receptionist" replace />;
  }
  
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
