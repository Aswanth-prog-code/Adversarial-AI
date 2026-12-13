import { useState } from 'react';
import { ArrowRight, ArrowLeft, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthPasswordField from '../components/AuthPasswordField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import api, { getErrorMessage } from '../services/api.js';

export default function Login() {
  const { login, loading: sessionLoading, authError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmailSent, setResetEmailSent] = useState(false);

  async function submitLogin(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await login(email, password, rememberMe);
      const target = location.state?.from;
      navigate(target ? `${target.pathname}${target.search || ''}${target.hash || ''}` : '/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function submitResetRequest(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setResetEmailSent(true);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  if (sessionLoading) return <LoadingSpinner label="Checking your session…" />;

  return (
    <AuthShell>
      <div className="auth-heading">
        <div className="auth-brand-mark"><ShieldCheck size={23} /></div>
        <div className="auth-brand-name">ADVERSA <b>AI</b></div>
        <p>Secure access to your AI workspace</p>
      </div>
      {forgotMode ? (
        <form className="auth-form" onSubmit={submitResetRequest}>
          <button type="button" className="auth-back-link" onClick={() => { setForgotMode(false); setError(''); setResetEmailSent(false); }}><ArrowLeft size={15} /> Back to login</button>
          <div className="auth-title"><h1>Reset your password</h1><p>We’ll send a secure password reset link if an account exists for that address.</p></div>
          {error && <ErrorMessage message={error} />}
          {resetEmailSent && <div className="auth-success" role="status">If an account exists for that email, a reset link has been sent.</div>}
          <label className="auth-field"><span>Email address</span><input type="email" autoComplete="email" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} /></label>
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Sending link…' : 'Send reset link'} <ArrowRight size={17} /></button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={submitLogin}>
          <div className="auth-title"><h1>Welcome back</h1><p>Sign in to continue to Adversa AI.</p></div>
          {(error || location.state?.message || authError) && <ErrorMessage message={error || location.state?.message || authError} />}
          <label className="auth-field"><span>Email address</span><input type="email" autoComplete="username" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} /></label>
          <AuthPasswordField value={password} onChange={event => setPassword(event.target.value)} />
          <div className="auth-options">
            <label className="auth-checkbox"><input type="checkbox" checked={rememberMe} onChange={event => setRememberMe(event.target.checked)} /><span>Remember me</span></label>
            <button type="button" className="auth-text-button" onClick={() => { setForgotMode(true); setError(''); }}>Forgot password?</button>
          </div>
          <button className="auth-submit" type="submit" disabled={busy || !email.trim() || !password}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} /></button>
          <p className="auth-switch">New to Adversa AI? <Link to="/register">Create an account</Link></p>
        </form>
      )}
      <p className="auth-footnote"><ShieldCheck size={14} /> Your account is secured by Supabase Authentication.</p>
    </AuthShell>
  );
}

export function AuthShell({ children }) {
  return (
    <main className="auth-screen">
      <div className="auth-glow auth-glow-one" /><div className="auth-glow auth-glow-two" />
      <section className="auth-card">
        {children}
      </section>
      <div className="auth-footer"><span>ADVERSA AI</span><span>Think clearly. Secure confidently.</span></div>
    </main>
  );
}
