import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Download, ShieldAlert, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FindingCard from '../components/FindingCard.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import { formatDate } from '../components/RecentScans.jsx';

export default function ScanResults() {
  const { id } = useParams();
  const [scan, setScan] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get(`/scan/${id}`).then(({ data }) => { if (active) setScan(data); })
      .catch(err => { if (active) setError(getErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading scan findings…" />;
  if (error) return <div className="page-stack"><ErrorMessage message={error} /><Link to="/history" className="button button-secondary">Back to history</Link></div>;
  const findings = scan?.findings || [];
  return (
    <div className="page-stack">
      <div className="results-toolbar"><Link to="/history" className="back-link"><ArrowLeft size={16} /> Scan history</Link><button className="button button-secondary" onClick={() => window.print()}><Download size={15} /> Print results</button></div>
      <section className="result-hero">
        <div><div className="result-kicker">{scan.endpoint === 'Demo Mode' ? 'DEMO SCAN' : 'AUTHORIZED ENDPOINT SCAN'}</div><h2>{scan.endpoint}</h2><p>Scan ID <code>{scan.id}</code> <span>·</span> {formatDate(scan.createdAt)}</p></div>
        <div className={`score-ring ${scan.riskScore >= 60 ? 'score-danger' : scan.riskScore >= 25 ? 'score-warn' : 'score-safe'}`}><strong>{scan.riskScore}</strong><span>RISK / 100</span></div>
      </section>
      <section className="stats-grid result-stats">
        <div className="mini-stat"><span>Total tests</span><strong>{scan.totalTests}</strong></div>
        <div className="mini-stat"><span>Passed checks</span><strong className="text-green">{scan.passedTests}</strong></div>
        <div className="mini-stat"><span>Heuristic findings</span><strong className={scan.failedTests ? 'text-pink' : 'text-green'}>{scan.failedTests}</strong></div>
        <div className="mini-stat"><span>Assessment</span><strong className="assessment"><span className={`status-label ${scan.failedTests ? 'failed' : 'passed'}`}>{scan.failedTests ? 'Review' : 'Clear'}</span></strong></div>
      </section>
      <section className="panel findings-panel">
        <div className="panel-header"><div><h3>Individual test findings</h3><p>Each result is a heuristic signal; keyword matches may be false positives.</p></div><span className="finding-count">{findings.length} tests</span></div>
        <div className="finding-list">{findings.map((finding, index) => <FindingCard key={`${finding.testName}-${index}`} finding={finding} index={index} />)}</div>
        <div className="results-disclaimer">{scan.failedTests ? <ShieldAlert size={16} /> : <ShieldCheck size={16} />} Rule-based results are not a guarantee of security. Validate findings with contextual review.</div>
      </section>
    </div>
  );
}
