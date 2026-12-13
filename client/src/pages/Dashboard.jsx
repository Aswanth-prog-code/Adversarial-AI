import { useEffect, useState } from 'react';
import { Activity, ArrowRight, Bug, CircleHelp, Layers3, Plus, Shield, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import RecentScans from '../components/RecentScans.jsx';
import RiskChart from '../components/RiskChart.jsx';
import StatCard from '../components/StatCard.jsx';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError('');
    try { setStats((await api.get('/dashboard/stats')).data); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  if (loading) return <LoadingSpinner label="Loading security overview…" />;
  return (
    <div className="page-stack">
      {error && <ErrorMessage message={error} onRetry={load} />}
      <section className="welcome-banner">
        <div className="welcome-orb orb-one" /><div className="welcome-orb orb-two" />
        <div className="welcome-copy"><div className="welcome-kicker"><Activity size={14} /> SECURITY POSTURE</div><h2>Discover vulnerabilities<br />before attackers do.</h2><p>Continuously evaluate chatbot behavior with deterministic, transparent security checks.</p>
          <Link className="button button-primary" to="/scan/new">Start a security scan <ArrowRight size={17} /></Link>
        </div>
        <div className="banner-art"><div className="shield-glow"><Shield size={82} strokeWidth={1.2} /></div><div className="orbit orbit-a" /><div className="orbit orbit-b" /><span className="orbit-dot dot-a" /><span className="orbit-dot dot-b" /></div>
      </section>

      <section className="stats-grid">
        <StatCard label="Total scans" value={stats?.totalScans ?? 0} detail="Saved scan runs" icon={Layers3} tone="purple" />
        <StatCard label="Security tests" value={stats?.totalTests ?? 0} detail="Tests executed" icon={Activity} tone="blue" />
        <StatCard label="Heuristic findings" value={stats?.vulnerabilities ?? 0} detail="Require human review" icon={Bug} tone="pink" />
        <StatCard label="Average risk score" value={`${stats?.averageRiskScore ?? 0}`} detail="Out of 100" icon={TrendingUp} tone="cyan" />
      </section>

      <section className="dashboard-grid">
        <article className="panel recent-panel"><div className="panel-header"><div><h3>Recent scans</h3><p>Your latest chatbot security evaluations</p></div><Link className="subtle-link" to="/history">View history <ArrowRight size={14} /></Link></div>
          {stats && <RecentScans scans={stats.recentScans} />}
        </article>
        <article className="panel risk-panel"><div className="panel-header"><div><h3>Risk distribution</h3><p>All recorded test outcomes</p></div><CircleHelp size={16} className="muted-icon" /></div><RiskChart data={stats?.riskDistribution} /></article>
      </section>

      <section className="panel category-panel"><div className="panel-header"><div><h3>Security categories</h3><p>Test coverage and heuristic findings by category</p></div><Link className="subtle-link" to="/scan/new"><Plus size={15} /> New scan</Link></div>
        {stats?.categoryDistribution?.some(item => item.tests > 0) ? (
          <div className="bar-chart"><ResponsiveContainer width="100%" height={220}>
            <BarChart data={stats.categoryDistribution} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
              <CartesianGrid stroke="#202a40" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: '#8b96ae', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#68748d', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: '#121a2c', border: '1px solid #26314a', borderRadius: 10, color: '#edf1ff' }} />
              <Bar dataKey="tests" name="Tests" fill="#7465f5" radius={[5, 5, 0, 0]} />
              <Bar dataKey="findings" name="Findings" fill="#32c4da" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer></div>
        ) : <div className="chart-empty">Category analytics will appear after your first scan.</div>}
      </section>
      <footer className="page-footer"><span>Adversa AI</span><span>Findings are heuristic signals. Validate before taking action.</span></footer>
    </div>
  );
}
