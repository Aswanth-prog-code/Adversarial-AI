import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FlaskConical, ShieldCheck } from 'lucide-react';
import ScanForm from '../components/ScanForm.jsx';
import ScanProgress from '../components/ScanProgress.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import api, { getErrorMessage } from '../services/api.js';

export default function NewScan() {
  const [busy, setBusy] = useState(false);
  const [activeDemoMode, setActiveDemoMode] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  async function submit(form) {
    setBusy(true);
    setActiveDemoMode(form.demoMode);
    setError('');
    try {
      const { data } = await api.post('/scan/start', form);
      navigate(`/scans/${data.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally { setBusy(false); }
  }

  async function connectionTest(form) {
    try { return (await api.post('/scan/connection-test', form)).data; }
    catch (error) { throw new Error(getErrorMessage(error)); }
  }

  return (
    <div className="page-stack narrow-page">
      <div className="page-intro"><div className="intro-icon"><FlaskConical size={20} /></div><div><h2>Configure a security scan</h2><p>Choose categories and run deterministic tests against a local simulation or explicitly authorized chatbot API.</p></div></div>
      <div className="notice-card"><ShieldCheck size={17} /><span><b>Responsible testing:</b> Only scan endpoints you own or have explicit permission to assess. Live targets must also be allowlisted by the server operator.</span></div>
      {error && <ErrorMessage message={error} />}
      {busy && <ScanProgress demoMode={activeDemoMode} />}
      <ScanForm onSubmit={submit} onConnectionTest={connectionTest} busy={busy} />
    </div>
  );
}
