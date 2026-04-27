import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/auth/LoginPage';
import LanguageToggle from './components/atoms/LanguageToggle';

function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

// Placeholder dashboard — replaced in Phase 3+
function DashboardPlaceholder() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-surface-50">
      {/* Top bar */}
      <header className="flex items-center justify-between px-6 py-3 bg-white border-b border-surface-200">
        <span className="text-lg font-bold text-primary-700">{t('app.name')}</span>
        <div className="flex items-center gap-3">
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
      </header>
      <main className="p-6">
        <p className="text-surface-900 font-medium">{t('auth.welcome')}</p>
        <p className="text-surface-500 mt-1 text-sm">Role: {user?.role}</p>
      </main>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPlaceholder />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
