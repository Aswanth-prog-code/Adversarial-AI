import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Brain, FileText, History, LayoutDashboard, LogOut, Plus, Settings, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const links = [
  { to: '/', label: 'Main Dashboard', icon: LayoutDashboard, end: true },
  { to: '/think', label: 'Adversa Think', icon: Brain },
  { to: '/shield', label: 'Adversa Shield', icon: Shield },
  { to: '/scan/new', label: 'New Security Scan', icon: Plus },
  { to: '/history', label: 'Shared History', icon: History },
  { to: '/reports', label: 'Reports', icon: FileText },
  { to: '/settings', label: 'Settings', icon: Settings }
];

export default function Sidebar() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    const message = await logout();
    navigate('/login', { replace: true, state: message ? { message } : undefined });
    setLoggingOut(false);
  }

  return (
    <aside className="sidebar">
      <NavLink to="/" className="brand">
        <span className="brand-mark"><Shield size={20} /></span>
        <span>Adversa <b>AI</b></span>
      </NavLink>
      <div className="nav-caption">ADVERSA WORKSPACE</div>
      <nav className="nav-links">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
          </NavLink>
        ))}
        <button type="button" className="nav-link logout-link" onClick={handleLogout} disabled={loggingOut}>
          <LogOut size={18} strokeWidth={1.8} /><span>{loggingOut ? 'Signing out…' : 'Sign out'}</span>
        </button>
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-status"><span className="status-dot" /> Product workspaces ready</div>
        <div className="sidebar-user">{user?.fullName || user?.email || 'Signed in'}</div>
        <div className="sidebar-version">Adversa AI <span>v1.0 MVP</span></div>
      </div>
    </aside>
  );
}
