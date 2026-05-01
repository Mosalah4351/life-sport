import { BrowserRouter, Routes, Route, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell } from 'lucide-react';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/auth/LoginPage';
import LanguageToggle from './components/atoms/LanguageToggle';
import AlertBadge from './components/atoms/AlertBadge';
import AlertContainer from './components/organisms/AlertContainer';
import AlertPopover from './components/organisms/AlertPopover';
import { markAlertsRead } from './store/slices/alertSlice';
import PatientsListPage from './pages/patients/PatientsListPage';
import PatientRegistrationPage from './pages/patients/PatientRegistrationPage';
import PatientProfilePage from './pages/patients/PatientProfilePage';
import CompaniesPage from './pages/companies/CompaniesPage';
import CheckinPage from './pages/checkins/CheckinPage';
import QueuePage from './pages/checkins/QueuePage';
import AdminDashboard from './pages/dashboard/AdminDashboard';
import PatientPortal from './pages/portal/PatientPortal';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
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

  const [isPopoverOpen, setIsPopoverOpen] = useState(false);

  const handleNotificationsClick = () => {
    dispatch(markAlertsRead());
    setIsPopoverOpen(!isPopoverOpen);
  };

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-surface-200">
        <span className="text-lg font-bold text-primary-700 cursor-pointer" onClick={() => navigate('/')}>
          {t('app.name')}
        </span>
        <div className="flex items-center gap-6">
          <nav className="hidden md:flex items-center gap-4 text-sm font-medium text-surface-600">
            {user?.role !== 'patient' && (
              <>
                <button onClick={() => navigate('/patients')} className="hover:text-primary-600 transition-colors">{t('nav.patients')}</button>
                <button onClick={() => navigate('/companies')} className="hover:text-primary-600 transition-colors">{t('nav.companies')}</button>
                <button onClick={() => navigate('/checkins')} className="hover:text-primary-600 transition-colors">{t('nav.checkins')}</button>
              </>
            )}
          </nav>
          <div className="flex items-center gap-3 border-s border-surface-200 ps-4 relative">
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
            <LanguageToggle />
            <button
              type="button"
              onClick={logout}
              className="text-sm text-surface-500 hover:text-surface-700 transition-colors duration-200
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
            >
              {t('nav.logout')}
            </button>
          </div>
        </div>
      </header>
      <main>
        <Outlet />
      </main>
      <AlertContainer />
    </div>
  );
}

function DashboardSwitcher() {
  const { user } = useAuth();
  
  if (user?.role === 'patient') {
    return <PatientPortal />;
  }
  
  if (user?.role === 'admin' || user?.role === 'receptionist') {
    return <AdminDashboard />;
  }
  
  return (
    <div className="p-6">
      <p className="text-surface-900 font-medium">Welcome, {user?.name}</p>
      <p className="text-surface-500 mt-1 text-sm">Role: {user?.role}</p>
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
          <Route path="patients" element={<PatientsListPage />} />
          <Route path="patients/new" element={<PatientRegistrationPage />} />
          <Route path="patients/:id" element={<PatientProfilePage />} />
          <Route path="companies" element={<CompaniesPage />} />
          <Route path="checkins" element={<CheckinPage />} />
          <Route path="checkins/queue" element={<QueuePage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
