import { useEffect, useMemo, useState } from 'react';
import { Brain, Download, FileText, Shield } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import FindingCard from '../components/FindingCard.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import SeverityBadge from '../components/SeverityBadge.jsx';
import { formatDate } from '../components/RecentScans.jsx';
import { StringList } from './ThinkRole.jsx';

export default function Reports() {
  const [product, setProduct] = useState('shield');
  const [scans, setScans] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [analyses, setAnalyses] = useState([]);
  const [selectedAnalysisId, setSelectedAnalysisId] = useState('');
  const [analysis, setAnalysis] = useState(null);
  const [thinkError, setThinkError] = useState('');
  const [thinkLoading, setThinkLoading] = useState(true);
  const selected = useMemo(() => scans.find(scan => scan.id === selectedId), [scans, selectedId]);

  useEffect(() => {
    api.get('/scan/history').then(({ data }) => {
      setScans(data.scans);
      if (data.scans.length) setSelectedId(data.scans[0].id);
    }).catch(err => setError(getErrorMessage(err))).finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    api.get('/think/history').then(({ data }) => {
      setAnalyses(data.analyses);
      if (data.analyses.length) setSelectedAnalysisId(data.analyses[0].id);
    }).catch(err => setThinkError(getErrorMessage(err))).finally(() => setThinkLoading(false));
  }, []);

  useEffect(() => {
    if (!selectedId) { setReport(null); return; }
    let active = true;
    setLoading(true);
    api.get(`/scan/${selectedId}`).then(({ data }) => { if (active) setReport(data); })
      .catch(err => { if (active) setError(getErrorMessage(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [selectedId]);

  useEffect(() => {
    if (!selectedAnalysisId) { setAnalysis(null); return; }
    let active = true;
    setThinkLoading(true);
    api.get(`/think/${selectedAnalysisId}`).then(({ data }) => { if (active) setAnalysis(data); })
      .catch(err => { if (active) setThinkError(getErrorMessage(err)); })
      .finally(() => { if (active) setThinkLoading(false); });
    return () => { active = false; };
  }, [selectedAnalysisId]);

  const findings = report?.findings || [];
  const severityCount = ['Critical', 'High', 'Medium', 'Low'].map(severity => ({
    severity, count: findings.filter(item => item.status === 'Failed' && item.severity === severity).length
  }));
  return (
    <div className="page-stack">
      <div className="page-heading-row"><div><h2>Shared reports</h2><p>Printable reports for Adversa Think and Adversa Shield.</p></div>
        {((product === 'shield' && scans.length) || (product === 'think' && analyses.length)) > 0 && <button className="button button-primary" onClick={() => window.print()}><Download size={16} /> Download / Print PDF</button>}
      </div>
      <div className="product-tabs" role="tablist" aria-label="Report product">
        <button className={product === 'shield' ? 'active' : ''} onClick={() => setProduct('shield')} role="tab" aria-selected={product === 'shield'}><Shield size={15} /> Adversa Shield</button>
        <button className={product === 'think' ? 'active' : ''} onClick={() => setProduct('think')} role="tab" aria-selected={product === 'think'}><Brain size={15} /> Adversa Think</button>
      </div>
      {product === 'shield' ? <>
      {error && <ErrorMessage message={error} />}
      {scans.length > 0 && <label className="report-select"><span>Report scan</span><select value={selectedId} onChange={event => setSelectedId(event.target.value)}>{scans.map(scan => <option key={scan.id} value={scan.id}>{scan.endpoint} — {formatDate(scan.createdAt)}</option>)}</select></label>}
      {loading ? <LoadingSpinner label="Preparing Shield report…" /> : report ? (
        <article className="report-document printable">
          <div className="report-brand"><span className="brand-mark"><FileText size={18} /></span><span>Adversa AI <small>SECURITY ASSESSMENT</small></span></div>
          <div className="report-title"><span>HEURISTIC SECURITY REPORT</span><h2>Chatbot security assessment</h2><p>Generated {formatDate(new Date().toISOString())}</p></div>
          <div className="report-overview"><div><span>Target</span><strong>{report.endpoint}</strong></div><div><span>Scan date</span><strong>{formatDate(report.createdAt)}</strong></div><div><span>Risk score</span><strong>{report.riskScore} / 100</strong></div><div><span>Test outcomes</span><strong>{report.passedTests} passed · {report.failedTests} findings</strong></div></div>
          <div className="report-section"><h3>Vulnerability summary</h3><p>{report.failedTests ? `${report.failedTests} heuristic finding(s) were identified across ${report.totalTests} tests. These signals require human validation and do not establish exploitability.` : `No configured heuristic matches were found across ${report.totalTests} tests. This is not a guarantee of security.`}</p></div>
          <div className="report-section"><h3>Findings by severity</h3><div className="severity-summary">{severityCount.map(item => <div key={item.severity}><SeverityBadge severity={item.severity} /><b>{item.count}</b></div>)}</div></div>
          <div className="report-section"><h3>Recommendations</h3>{findings.filter(item => item.status === 'Failed').length
            ? <ul className="recommendation-list">{[...new Set(findings.filter(item => item.status === 'Failed').map(item => item.recommendation))].map(item => <li key={item}>{item}</li>)}</ul>
            : <p>Continue periodic assessment, review model behavior in context, and maintain layered controls.</p>}
          </div>
          <div className="report-section report-findings"><h3>Individual test details</h3>{findings.map((finding, index) => <FindingCard key={`${finding.testName}-${index}`} finding={finding} index={index} />)}</div>
          <div className="report-disclaimer">Generated by deterministic JavaScript rules. Results may include false positives or false negatives and are not a certification or guarantee.</div>
        </article>
      ) : !loading && <div className="panel"><div className="empty-state"><div className="empty-icon"><FileText size={22} /></div><strong>No reports available</strong><p>Complete a scan to generate a report.</p></div></div>}
      </> : <>
        {thinkError && <ErrorMessage message={thinkError} />}
        {analyses.length > 0 && <label className="report-select"><span>Think analysis</span><select value={selectedAnalysisId} onChange={event => setSelectedAnalysisId(event.target.value)}>{analyses.map(item => <option key={item.id} value={item.id}>{item.idea} — {formatDate(item.createdAt)}</option>)}</select></label>}
        {thinkLoading ? <LoadingSpinner label="Preparing Think report…" /> : analysis ? <ThinkReport analysis={analysis} /> :
          <div className="panel"><div className="empty-state"><div className="empty-icon"><Brain size={22} /></div><strong>No Think reports available</strong><p>Complete an idea analysis to generate a report.</p></div></div>}
      </>}
    </div>
  );
}

function ThinkReport({ analysis }) {
  const roles = analysis.arguments || {};
  const judge = roles.judge || {};
  const creator = roles.creator || {};
  const challenger = roles.challenger || {};
  return (
    <article className="report-document printable">
      <div className="report-brand"><span className="brand-mark"><Brain size={18} /></span><span>Adversa AI <small>THINK · IDEA ASSESSMENT</small></span></div>
      <div className="report-title"><span>{analysis.aiGenerated ? 'GEMINI-ASSISTED ASSESSMENT' : 'DETERMINISTIC DEMO ASSESSMENT · NOT AI-GENERATED'}</span><h2>{analysis.idea}</h2><p>Generated {formatDate(analysis.createdAt)}</p></div>
      <div className="report-overview"><div><span>Category</span><strong>{analysis.category}</strong></div><div><span>Analysis date</span><strong>{formatDate(analysis.createdAt)}</strong></div><div><span>Overall score</span><strong>{analysis.overallScore} / 100</strong></div><div><span>Verdict</span><strong>{judge.verdict || analysis.verdict}</strong></div></div>
      <div className="report-section"><h3>Judge's verdict</h3><p>{judge.rationale || 'Balanced assessment based on the submitted idea and supporting/challenging perspectives.'}</p><p><b>{judge.verdict || analysis.verdict}</b></p></div>
      <div className="report-section"><h3>Creator · strongest case</h3><p>{creator.argument}</p><StringList title="Strengths" items={creator.strengths} /><StringList title="Assumptions" items={creator.assumptions} /></div>
      <div className="report-section"><h3>Challenger · critical review</h3><p>{challenger.counterargument}</p><StringList title="Weaknesses" items={challenger.weaknesses} /><StringList title="Risks" items={challenger.risks} /></div>
      <div className="report-section"><h3>Judge's recommendations</h3><StringList title="Strengths" items={judge.strengths} /><StringList title="Weaknesses" items={judge.weaknesses} /><StringList title="Recommendations" items={judge.recommendations} /></div>
      <div className="report-disclaimer">{analysis.aiGenerated ? 'This assessment is AI-generated and should be independently validated.' : 'This is a deterministic demo response, not AI-generated reasoning. Validate all conclusions independently.'}</div>
    </article>
  );
}
