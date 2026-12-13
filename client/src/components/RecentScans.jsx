import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import SeverityBadge from './SeverityBadge.jsx';

export function formatDate(date) {
  return date ? new Date(date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) : '—';
}

export default function RecentScans({ scans = [] }) {
  if (!scans.length) return <div className="empty-state"><div className="empty-icon">◈</div><strong>No scans yet</strong><p>Start a demo scan to populate your security overview.</p><Link className="button button-secondary" to="/scan/new">Create your first scan</Link></div>;
  return (
    <div className="table-scroll">
      <table>
        <thead><tr><th>Scan target</th><th>Date</th><th>Tests</th><th>Findings</th><th>Risk score</th><th /></tr></thead>
        <tbody>
          {scans.map(scan => (
            <tr key={scan.id}>
              <td><span className="target-cell"><span className="target-icon">⌘</span><span>{scan.endpoint || 'Demo Mode'}</span></span></td>
              <td>{formatDate(scan.createdAt)}</td>
              <td>{scan.totalTests}</td>
              <td><span className={`status-label ${scan.failedTests ? 'failed' : 'passed'}`}>{scan.failedTests ? 'Findings' : 'Passed'}</span> <span className="muted">{scan.failedTests || 0}</span></td>
              <td><span className={`risk-number ${scan.riskScore >= 60 ? 'risk-high' : scan.riskScore >= 25 ? 'risk-medium' : 'risk-low'}`}>{scan.riskScore ?? 0}<small>/100</small></span></td>
              <td><Link aria-label="View scan results" className="row-action" to={`/scans/${scan.id}`}><ArrowUpRight size={17} /></Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
