import { lazy, Suspense } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar.jsx';
import Navbar from './components/Navbar.jsx';
import LoadingSpinner from './components/LoadingSpinner.jsx';
import { useAuth } from './context/AuthContext.jsx';

const Dashboard = lazy(() => import('./pages/UnifiedDashboard.jsx'));
const ShieldDashboard = lazy(() => import('./pages/Dashboard.jsx'));
const NewScan = lazy(() => import('./pages/NewScan.jsx'));
const ScanResults = lazy(() => import('./pages/ScanResults.jsx'));
const History = lazy(() => import('./pages/History.jsx'));
const Reports = lazy(() => import('./pages/Reports.jsx'));
const Settings = lazy(() => import('./pages/Settings.jsx'));
const ThinkHome = lazy(() => import('./pages/ThinkHome.jsx'));
const ThinkRole = lazy(() => import('./pages/ThinkRole.jsx'));
const ThinkResults = lazy(() => import('./pages/ThinkResults.jsx'));
const Login = lazy(() => import('./pages/Login.jsx'));
const Register = lazy(() => import('./pages/Register.jsx'));
const ResetPassword = lazy(() => import('./pages/ResetPassword.jsx'));

export default function App() {
  return (
    <Suspense fallback={<LoadingSpinner label="Opening Adversa AI…" />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route element={<RequireAuthentication />}>
          <Route element={<WorkspaceLayout />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/think" element={<ThinkHome />} />
            <Route path="/think/creator" element={<ThinkRole role="creator" />} />
            <Route path="/think/challenger" element={<ThinkRole role="challenger" />} />
            <Route path="/think/judge" element={<ThinkRole role="judge" />} />
            <Route path="/think/results/:id" element={<ThinkResults />} />
            <Route path="/shield" element={<ShieldDashboard />} />
            <Route path="/scan/new" element={<NewScan />} />
            <Route path="/scans/:id" element={<ScanResults />} />
            <Route path="/history" element={<History />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Route>
      </Routes>
    </Suspense>
  );
}

function RequireAuthentication() {
  const { user, loading, authError } = useAuth();
  const location = useLocation();
  if (loading) return <LoadingSpinner label="Restoring secure session…" />;
  if (!user) {
    return <Navigate to="/login" state={{ from: location, message: authError }} replace />;
  }
  return <Outlet />;
}

function WorkspaceLayout() {
  return (
    <div className="app-shell">
      <Sidebar />
      <main className="main-area">
        <Navbar />
        <div className="page-content"><Outlet /></div>
      </main>
    </div>
  );
}
