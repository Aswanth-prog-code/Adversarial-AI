import { useEffect, useState } from 'react';
import { CheckCircle2, Database, HeartPulse, Info, ShieldCheck, XCircle } from 'lucide-react';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';

export default function Settings() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  async function load() {
    setLoading(true); setError('');
    try { setHealth((await api.get('/health')).data); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);
  return (
    <div className="page-stack">
      <div className="page-heading-row"><div><h2>Settings & system status</h2><p>Application details and service health. Credentials are never shown here.</p></div></div>
      {error && <ErrorMessage message={error} onRetry={load} />}
      <div className="settings-grid">
        <section className="panel settings-card"><div className="settings-icon"><Info size={19} /></div><h3>Application</h3><p>Adversa AI</p><div className="settings-row"><span>Version</span><b>1.0 MVP</b></div><div className="settings-row"><span>Analysis engine</span><b>Deterministic JavaScript rules</b></div><div className="settings-row"><span>External AI provider</span><b>Not required</b></div></section>
        <section className="panel settings-card"><div className="settings-icon blue"><Database size={19} /></div><h3>Database connection</h3>{loading ? <LoadingSpinner label="Checking database…" /> : <><div className="service-status">{health?.database?.connected ? <CheckCircle2 className="text-green" size={18} /> : <XCircle className="text-amber" size={18} />}<strong>{health?.database?.connected ? 'Connected to Supabase' : health?.database?.mode === 'supabase' ? 'Supabase unavailable' : 'Local storage mode'}</strong></div><p>{health?.database?.reason || (health?.database?.connected ? 'Using the configured Supabase project.' : 'Add server credentials to enable Supabase persistence.')}</p><div className="settings-row"><span>Mode</span><b>{health?.database?.mode || 'Unavailable'}</b></div></>}</section>
        <section className="panel settings-card"><div className="settings-icon cyan"><HeartPulse size={19} /></div><h3>Backend health</h3>{loading ? <LoadingSpinner label="Checking API…" /> : <><div className="service-status">{health?.status === 'ok' ? <CheckCircle2 className="text-green" size={18} /> : <XCircle className="text-pink" size={18} />}<strong>{health?.status === 'ok' ? 'API operational' : 'API unavailable'}</strong></div><p>{health?.service || 'The backend could not be reached.'}</p><div className="settings-row"><span>Live scans</span><b>{health?.liveScansEnabled ? 'Allowlist configured' : 'Disabled until allowlisted'}</b></div></>}</section>
      </div>
      <section className="panel demo-info"><div className="settings-icon"><ShieldCheck size={19} /></div><div><h3>Demo Mode</h3><p>Runs a built-in simulated chatbot with intentionally safe and vulnerable synthetic examples. It makes no external network requests and uses synthetic canary values only. Configure Supabase to persist scan data there; without it, data is stored locally in the server data folder.</p></div></section>
    </div>
  );
}
