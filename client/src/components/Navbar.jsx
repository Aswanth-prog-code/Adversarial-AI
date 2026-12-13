import { ShieldCheck } from 'lucide-react';
import { useLocation } from 'react-router-dom';

const titles = {
  '/': 'Adversa AI Dashboard',
  '/think': 'Adversa Think · Challenge Every Idea',
  '/think/creator': 'Think · Creator',
  '/think/challenger': 'Think · Challenger',
  '/think/judge': 'Think · Judge',
  '/shield': 'Adversa Shield · Security Overview',
  '/scan/new': 'New Security Scan',
  '/history': 'Shared History',
  '/reports': 'Reports',
  '/settings': 'Settings'
};

export default function Navbar() {
  const { pathname } = useLocation();
  return (
    <header className="topbar">
      <div>
        <div className="eyebrow"><ShieldCheck size={14} /> ADVERSA AI · DUAL WORKSPACE</div>
        <h1>{pathname.startsWith('/scans/') ? 'Scan Results' : pathname.startsWith('/think/results/') ? 'Think Analysis' : titles[pathname] || 'Adversa AI'}</h1>
      </div>
      <div className="topbar-actions">
        <span className="secure-label"><span className="status-dot" /> Heuristic engine ready</span>
        <div className="avatar">A</div>
      </div>
    </header>
  );
}
