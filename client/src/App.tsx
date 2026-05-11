import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useTheme } from './hooks/useTheme';
import { Layout } from './components/Layout';
import { Login, Register } from './components/Auth';
import { Dashboard } from './components/Dashboard';
import { Stats } from './components/Stats';
import { Settings } from './components/Settings';
import { Shared } from './components/Shared';
import { Privacy } from './pages/Privacy';
import { Landing } from './pages/Landing';
import { Admin } from './components/Admin';
import './styles/global.css';

const PrivateRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        fontSize: '2rem'
      }}>
        ⏳
      </div>
    );
  }

  return user ? <>{children}</> : <Navigate to="/login" replace />;
};

const PublicRoute = ({ children }: { children: React.ReactNode }) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        fontSize: '2rem'
      }}>
        ⏳
      </div>
    );
  }

  return user ? <Navigate to="/app" replace /> : <>{children}</>;
};

const AppContent = () => {
  useTheme();

  return (
    <Routes>
      {/* Публичные страницы */}
      <Route path="/" element={<Landing />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/admin" element={<Admin />} />

      {/* Авторизация */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicRoute>
            <Register />
          </PublicRoute>
        }
      />

      {/* Приложение (защищённое) */}
      <Route
        path="/app"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="stats" element={<Stats />} />
        <Route path="shared" element={<Shared />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      {/* Редирект */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
};
