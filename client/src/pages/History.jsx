import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Brain, Clock3, Plus, Shield } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { formatDate } from '../components/RecentScans.jsx';

export default function History() {
  const [scans, setScans] = useState([]);
  const [analyses, setAnalyses] = useState([]);
  const [errors, setErrors] = useState([]);
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true);
    setErrors([]);
    const [shield, think] = await Promise.allSettled([
      api.get('/scan/history'),
      api.get('/think/history')
    ]);
    if (shield.status === 'fulfilled') setScans(shield.value.data.scans);
    else setErrors(items => [...items, `Shield history: ${getErrorMessage(shield.reason)}`]);
    if (think.status === 'fulfilled') setAnalyses(think.value.data.analyses);
    else setErrors(items => [...items, `Think history: ${getErrorMessage(think.reason)}`]);
    setLoading(false);
  }
  useEffect(() => { load(); }, []);
  return (
    <div className="page-stack">
      <div className="page-heading-row"><div><h2>Shared history</h2><p>Browse saved Think analyses and Shield security evaluations.</p></div><div className="history-actions"><Link to="/think" className="button button-secondary"><Brain size={16} /> New idea analysis</Link><Link to="/scan/new" className="button button-primary"><Plus size={17} /> New scan</Link></div></div>
      {errors.map(error => <ErrorMessage key={error} message={error} onRetry={load} />)}
      {loading ? <LoadingSpinner label="Loading shared history…" /> : <>
        <section className="panel history-panel"><div className="panel-header"><div><h3><Brain size={15} /> Adversa Think</h3><p>Idea challenges and balanced verdicts</p></div><Link className="subtle-link" to="/think">Challenge an idea <ArrowRight size={14} /></Link></div>
          {analyses.length ? <div className="table-scroll"><table>
            <thead><tr><th>Idea</th><th>Category</th><th>Date</th><th>Score</th><th>Verdict</th><th /></tr></thead>
            <tbody>{analyses.map(item => <tr key={item.id}>
              <td className="history-idea-cell">{item.idea}</td><td>{item.category}</td><td><span className="date-cell"><Clock3 size={13} />{formatDate(item.createdAt)}</span></td>
              <td><span className="risk-number">{item.overallScore}<small>/100</small></span></td><td className="history-verdict-cell">{item.verdict}</td>
              <td><Link to={`/think/results/${item.id}`} className="subtle-link">View analysis <ArrowUpRight size={14} /></Link></td>
            </tr>)}</tbody>
          </table></div> : <div className="empty-state"><strong>No Think analyses</strong><p>Completed idea challenges will appear here.</p><Link className="button button-secondary" to="/think">Analyze an idea</Link></div>}
        </section>
        <section className="panel history-panel"><div className="panel-header"><div><h3><Shield size={15} /> Adversa Shield</h3><p>Stored chatbot security evaluations</p></div><Link className="subtle-link" to="/shield">Open Shield <ArrowRight size={14} /></Link></div>
          {scans.length ? <div className="table-scroll"><table>
            <thead><tr><th>Scan ID</th><th>Target</th><th>Date</th><th>Tests</th><th>Findings</th><th>Risk score</th><th /></tr></thead>
            <tbody>{scans.map(scan => <tr key={scan.id}>
              <td><span className="id-short">{scan.id.slice(0, 8)}…</span></td><td>{scan.endpoint}</td><td><span className="date-cell"><Clock3 size={13} />{formatDate(scan.createdAt)}</span></td>
              <td>{scan.totalTests}</td><td><span className={`status-label ${scan.failedTests ? 'failed' : 'passed'}`}>{scan.failedTests ? 'Findings' : 'Passed'}</span> <span className="muted">{scan.failedTests || 0}</span></td>
              <td><span className={`risk-number ${scan.riskScore >= 60 ? 'risk-high' : scan.riskScore >= 25 ? 'risk-medium' : 'risk-low'}`}>{scan.riskScore}<small>/100</small></span></td>
              <td><Link to={`/scans/${scan.id}`} className="subtle-link">View results <ArrowUpRight size={14} /></Link></td>
            </tr>)}</tbody>
          </table></div> : <div className="empty-state"><strong>No Shield scans</strong><p>Completed scans will appear here.</p><Link className="button button-secondary" to="/scan/new">Start a scan</Link></div>}
        </section>
      </>}
    </div>
  );
}
