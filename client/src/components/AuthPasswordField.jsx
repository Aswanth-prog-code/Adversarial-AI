import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function AuthPasswordField({
  label = 'Password',
  value,
  onChange,
  autoComplete = 'current-password',
  required = true,
  minLength,
  maxLength = 128
}) {
  const [visible, setVisible] = useState(false);
  return (
    <label className="auth-field">
      <span>{label}</span>
      <span className="auth-password-wrap">
        <input
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          autoComplete={autoComplete}
          required={required}
          minLength={minLength}
          maxLength={maxLength}
        />
        <button type="button" className="auth-password-toggle" onClick={() => setVisible(state => !state)} aria-label={visible ? 'Hide password' : 'Show password'}>
          {visible ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </span>
    </label>
  );
}
