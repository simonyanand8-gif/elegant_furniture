import React, { useMemo, useState } from 'react';
import { X, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

function getPasswordScore(pw) {
  let score = 0;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[a-z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
}

export default function AuthModal({ t, onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+374 ');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const am = t.authModal;
  const pwScore = useMemo(() => getPasswordScore(password), [password]);
  const pwColor = pwScore <= 2 ? '#d9534f' : pwScore <= 4 ? '#e09f3e' : '#2f9e6b';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register({ fullName, phone, email, password });
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-panel" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h3>{mode === 'login' ? am.loginTitle : am.registerTitle}</h3>
          <button type="button" className="icon-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'login' ? 'btn-gold' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            {am.loginTab}
          </button>
          <button
            type="button"
            className={`btn btn-sm ${mode === 'register' ? 'btn-gold' : 'btn-outline'}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            {am.registerTab}
          </button>
        </div>

        {error && <div className="alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="field-group" style={{ marginBottom: 12 }}>
                <label>{am.fullName}</label>
                <input
                  type="text"
                  className="input"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="field-group" style={{ marginBottom: 12 }}>
                <label>{am.phone}</label>
                <input
                  type="tel"
                  className="input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="field-group" style={{ marginBottom: 12 }}>
            <label>{am.email}</label>
            <input
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          <div className="field-group" style={{ marginBottom: 16 }}>
            <label>{am.password}</label>
            <input
              type="password"
              className="input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              required
            />
            {mode === 'register' && (
              <>
                <div className="pw-meter">
                  <div
                    className="pw-meter-fill"
                    style={{ width: `${(pwScore / 5) * 100}%`, background: pwColor }}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                  {am.pwHint}
                </small>
              </>
            )}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: '0.77rem',
              color: '#9ce6be',
              marginBottom: 16
            }}
          >
            <ShieldCheck size={15} />
            <span>{am.securityNote}</span>
          </div>

          <button type="submit" className="btn btn-gold" style={{ width: '100%' }} disabled={loading}>
            <Lock size={15} />
            {loading ? am.wait : mode === 'login' ? am.loginBtn : am.registerBtn}
          </button>
        </form>
      </div>
    </div>
  );
}
