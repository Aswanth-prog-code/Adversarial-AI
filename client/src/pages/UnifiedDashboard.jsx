import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Brain, Bug, Clock3, Layers3, Shield, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import StatCard from '../components/StatCard.jsx';
import { formatDate } from '../components/RecentScans.jsx';

export default function UnifiedDashboard() {
  const [overview, setOverview] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setOverview((await api.get('/dashboard/overview')).data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const activity = [
    ...(overview?.think.recentAnalyses || []).map(item => ({
      ...item, product: 'Think', to: `/think/results/${item.id}`
    })),
    ...(overview?.shield.recentScans || []).map(item => ({
      ...item, product: 'Shield', title: item.endpoint || 'Security scan', to: `/scans/${item.id}`
    }))
  ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 8);

  if (loading) return <LoadingSpinner label="Loading Adversa AI overview…" />;

  return (
    <div className="page-stack">
      {error && <ErrorMessage message={error} onRetry={load} />}
      <section className="unified-hero">
        <div>
          <div className="welcome-kicker"><Sparkles size={14} /> ONE WORKSPACE · TWO PRODUCTS</div>
          <h2>Challenge ideas.<br />Secure AI experiences.</h2>
          <p>Adversa AI brings critical thinking and chatbot security testing together in one workspace.</p>
        </div>
        <div className="unified-hero-mark"><Brain size={35} /><span>+</span><Shield size={35} /></div>
      </section>

      <section className="product-card-grid" aria-label="Adversa products">
        <Link className="product-card think-product" to="/think">
          <div className="product-card-icon"><Brain size={22} /></div>
          <span className="product-overline">ADVERSA THINK</span>
          <h3>Challenge Every Idea.</h3>
          <p>Build a stronger case with Creator, Challenger, and Judge perspectives.</p>
          <span className="product-card-action">Explore Think <ArrowRight size={16} /></span>
        </Link>
        <Link className="product-card shield-product" to="/shield">
          <div className="product-card-icon"><Shield size={22} /></div>
          <span className="product-overline">ADVERSA SHIELD</span>
          <h3>AI Chatbot Security Testing.</h3>
          <p>Run transparent, heuristic security checks against your chatbot.</p>
          <span className="product-card-action">Open Shield <ArrowRight size={16} /></span>
        </Link>
      </section>

      {overview && <section className="stats-grid">
        <StatCard label="Ideas analyzed" value={overview.think.totalIdeas} detail="Saved Think analyses" icon={Brain} tone="purple" />
        <StatCard label="Shield scans" value={overview.shield.totalScans} detail="Saved security evaluations" icon={Layers3} tone="blue" />
        <StatCard label="Heuristic findings" value={overview.shield.vulnerabilities} detail="Require human review" icon={Bug} tone="pink" />
        <StatCard label="Average risk score" value={overview.shield.averageRiskScore} detail="Shield · out of 100" icon={Activity} tone="cyan" />
      </section>}

      <section className="panel activity-panel">
        <div className="panel-header">
          <div><h3>Recent activity</h3><p>Latest saved work across both products</p></div>
          <Link className="subtle-link" to="/history">Shared history <ArrowRight size={14} /></Link>
        </div>
        {activity.length ? <div className="activity-list">
          {activity.map(item => (
            <Link className="activity-row" key={`${item.product}-${item.id}`} to={item.to}>
              <span className={`activity-product-icon ${item.product.toLowerCase()}`}>{item.product === 'Think' ? <Brain size={17} /> : <Shield size={17} />}</span>
              <span className="activity-main">
                <strong>{item.product === 'Think' ? item.idea : item.title}</strong>
                <small>{item.product === 'Think' ? `Think · ${item.category}` : `Shield · ${item.totalTests} checks · ${item.failedTests} findings`}</small>
              </span>
              <span className="activity-date"><Clock3 size={13} />{formatDate(item.createdAt)}</span>
              <ArrowRight className="activity-arrow" size={16} />
            </Link>
          ))}
        </div> : <div className="empty-state"><div className="empty-icon"><Activity size={20} /></div><strong>No activity recorded yet</strong><p>Start a Think analysis or a Shield scan to see recent work here.</p><div className="empty-actions"><Link className="button button-secondary" to="/think">Try Think</Link><Link className="button button-secondary" to="/scan/new">Start a scan</Link></div></div>}
      </section>
      <footer className="page-footer"><span>Adversa AI</span><span>Think demo analyses are labelled; Shield findings are heuristic signals.</span></footer>
    </div>
  );
}
