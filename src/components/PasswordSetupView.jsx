import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function PasswordSetupView({ email, onDone }) {
  const { updatePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      await updatePassword(password);
      onDone();
    } catch (err) {
      setError(err.message || 'Could not save password');
      setLoading(false);
    }
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo auth-logo-wordmark">
          <img src="/geocollect-logo-passport-v2.png" alt="GeoCollect" />
        </div>
        <h1 className="auth-title">Add a Password?</h1>
        <p className="auth-subtitle auth-subtitle-centered">
          {email ? `Use ${email} with a password next time, or keep using Google.` : 'Use a password next time, or keep using Google.'}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
            required
            minLength={6}
          />
          <input
            type="password"
            placeholder="Confirm password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="auth-input"
            required
            minLength={6}
          />
          {error && <div className="auth-error">{error}</div>}
          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading ? '...' : 'Save Password'}
          </button>
          <button type="button" className="auth-btn-secondary" onClick={onDone} disabled={loading}>
            Skip for Now
          </button>
        </form>
      </div>
    </div>
  );
}
