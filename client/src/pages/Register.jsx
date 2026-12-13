import { useState } from 'react';
import { ArrowRight, Check, ShieldCheck } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import AuthPasswordField from '../components/AuthPasswordField.jsx';
import ErrorMessage from '../components/ErrorMessage.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { getErrorMessage } from '../services/api.js';
import { AuthShell } from './Login.jsx';

function passwordScore(password) {
  return [
    password.length >= 10,
    /[a-z]/.test(password),
    /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password)
  ].filter(Boolean).length;
}

const strengthNames = ['Enter a password', 'Very weak', 'Weak', 'Fair', 'Good', 'Strong'];

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ fullName: '', email: '', password: '', confirmPassword: '', termsAccepted: false });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const strength = passwordScore(form.password);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!form.termsAccepted) {
      setError('Please accept the Terms and Conditions to continue.');
      return;
    }
    setBusy(true);
    try {
      const result = await register(form);
      if (result.confirmationRequired) {
        navigate('/login', {
          replace: true,
          state: { message: 'Your account was created. Check your email to confirm it before signing in.' }
        });
      } else {
        navigate('/', { replace: true });
      }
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
        <p>Create your secure workspace account</p>
      </div>
      <form className="auth-form auth-register-form" onSubmit={submit}>
        <div className="auth-title"><h1>Create an account</h1><p>One account for Adversa Think and Adversa Shield.</p></div>
        {error && <ErrorMessage message={error} />}
        <label className="auth-field"><span>Full name</span><input type="text" autoComplete="name" minLength={2} maxLength={100} required value={form.fullName} onChange={event => setForm({ ...form, fullName: event.target.value })} /></label>
        <label className="auth-field"><span>Email address</span><input type="email" autoComplete="email" maxLength={254} required value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
        <AuthPasswordField label="Password" autoComplete="new-password" minLength={10} value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} />
        <div className="password-strength" aria-live="polite">
          <div className="password-strength-track">{[1, 2, 3, 4, 5].map(level => <span key={level} className={strength >= level ? `strength-${strength}` : ''} />)}</div>
          <small>{form.password ? `Strength: ${strengthNames[strength]}` : 'Use at least 10 characters; a mix of character types is recommended.'}</small>
        </div>
        <AuthPasswordField label="Confirm password" autoComplete="new-password" minLength={10} value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} />
        {form.confirmPassword && <div className={`password-match ${form.password === form.confirmPassword ? 'match-ok' : 'match-error'}`} role="status">
          {form.password === form.confirmPassword ? <><Check size={14} /> Passwords match</> : 'Passwords do not match'}
        </div>}
        <label className="auth-checkbox auth-terms"><input type="checkbox" checked={form.termsAccepted} onChange={event => setForm({ ...form, termsAccepted: event.target.checked })} /><span>I agree to the Terms and Conditions.</span></label>
        <button className="auth-submit" type="submit" disabled={busy || !form.termsAccepted}>{busy ? 'Creating account…' : 'Create account'} <ArrowRight size={17} /></button>
        <p className="auth-switch">Already have an account? <Link to="/login">Sign in</Link></p>
      </form>
      <p className="auth-footnote"><ShieldCheck size={14} /> Passwords are processed by Supabase Auth and are never stored by Adversa AI.</p>
    </AuthShell>
  );
}
