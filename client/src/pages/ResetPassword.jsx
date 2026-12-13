import { useEffect, useState } from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthPasswordField from '../components/AuthPasswordField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { AuthShell } from './Login.jsx';

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();
  const { completePasswordReset } = useAuth();
  const [tokens, setTokens] = useState(null);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.hash.replace(/^#/, ''));
    if (params.get('type') === 'recovery' && params.get('access_token') && params.get('refresh_token')) {
      setTokens({ access_token: params.get('access_token'), refresh_token: params.get('refresh_token') });
      window.history.replaceState({}, document.title, `${location.pathname}${location.search}`);
    } else {
      setError('This password reset link is invalid or has expired. Request a new link to continue.');
    }
  }, [location.hash, location.pathname, location.search]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await completePasswordReset({
        ...tokens,
        password
      });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthShell>
      <div className="auth-heading auth-heading-compact">
        <div className="auth-brand-mark"><ShieldCheck size={22} /></div>
        <div className="auth-brand-name">ADVERSA <b>AI</b></div>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <div className="auth-title"><h1>Set a new password</h1><p>Choose a password with at least 10 characters.</p></div>
        {error && <ErrorMessage message={error} />}
        {tokens ? <>
          <AuthPasswordField label="New password" autoComplete="new-password" minLength={10} value={password} onChange={event => setPassword(event.target.value)} />
          <AuthPasswordField label="Confirm new password" autoComplete="new-password" minLength={10} value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} />
          <button className="auth-submit" type="submit" disabled={busy}>{busy ? 'Updating password…' : 'Update password'} <ArrowRight size={17} /></button>
        </> : <Link className="auth-submit auth-link-submit" to="/login">Return to sign in <ArrowRight size={17} /></Link>}
      </form>
    </AuthShell>
  );
}
