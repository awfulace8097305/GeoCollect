import { useState } from 'react';
import { useAuth } from '../AuthContext';

export default function AuthView() {
  const {
    passwordRecovery,
    sendPasswordReset,
    signInWithEmail,
    signInWithGoogle,
    signUpWithEmail,
    updatePassword,
  } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  const fmtError = (err) => {
    const msg = err.message || err.code?.replace('auth/', '').replace(/-/g, ' ') || 'Something went wrong';
    return msg.charAt(0).toUpperCase() + msg.slice(1);
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Enter your email first');
      return;
    }
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await sendPasswordReset(email);
      setSuccess('Reset link sent! Check your inbox.');
    } catch (err) {
      setError(fmtError(err));
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (passwordRecovery) {
        await updatePassword(password);
        setSuccess('Password updated. You can keep playing.');
      } else if (isLogin) {
        await signInWithEmail(email, password);
      } else {
        const data = await signUpWithEmail(email, password);
        if (data?.user && !data?.session) {
          setSuccess('Account created. Check your inbox to confirm your email.');
        }
      }
    } catch (err) {
      setError(fmtError(err));
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(fmtError(err));
      setLoading(false);
    }
  };

  const modeTitle = passwordRecovery ? 'Reset your passport key' : isLogin ? 'Welcome back' : 'Start your atlas';
  const modeSubtitle = passwordRecovery
    ? 'Choose a new password and get back to your collection.'
    : isLogin
      ? 'Log in to keep collecting, trading, and filling the world map.'
      : 'Create an account to save every stamp, pack, and map challenge.';
  const primaryLabel = loading ? 'Working...' : passwordRecovery ? 'Update Password' : isLogin ? 'Log In' : 'Sign Up';

  return (
    <div className="auth-screen">
      <div className="auth-map-grid" aria-hidden="true" />
      <div className="auth-card">
        <div className="auth-logo auth-logo-wordmark">
          <img src="/geocollect-logo-passport-v2.png" alt="GeoCollect" />
        </div>
        <h1 className="auth-title auth-title-hidden">GeoCollect</h1>
        <p className="auth-subtitle">
          {passwordRecovery ? modeTitle : modeSubtitle}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          {!passwordRecovery && (
            <input
              type="email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="auth-input"
              required
            />
          )}
          <input
            type="password"
            placeholder={passwordRecovery ? 'New password' : 'Password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
            required
            minLength={6}
          />
          {error && <div className="auth-error">{error}</div>}
          {success && <div className="auth-success">{success}</div>}
          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {primaryLabel}
          </button>
          {isLogin && !passwordRecovery && (
            <button type="button" className="auth-forgot" onClick={handleForgotPassword} disabled={loading}>
              Forgot password?
            </button>
          )}
        </form>

        {!passwordRecovery && (
          <>
            <div className="auth-divider">
              <span>or</span>
            </div>

            <button className="auth-btn-google" onClick={handleGoogle} disabled={loading}>
              <svg width="18" height="18" viewBox="0 0 18 18" style={{ flexShrink: 0 }}>
                <path d="M16.51 8H8.98v3h4.3c-.18 1-.74 1.48-1.6 2.04v2.01h2.6a7.8 7.8 0 0 0 2.38-5.88c0-.57-.05-.66-.15-1.18z" fill="#4285F4"/>
                <path d="M8.98 17c2.16 0 3.97-.72 5.3-1.94l-2.6-2a4.8 4.8 0 0 1-7.18-2.54H1.83v2.07A8 8 0 0 0 8.98 17z" fill="#34A853"/>
                <path d="M4.5 10.52a4.8 4.8 0 0 1 0-3.04V5.41H1.83a8 8 0 0 0 0 7.18l2.67-2.07z" fill="#FBBC05"/>
                <path d="M8.98 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.59A8 8 0 0 0 1.83 5.4l2.67 2.07A4.77 4.77 0 0 1 8.98 3.58z" fill="#EA4335"/>
              </svg>
              Continue with Google
            </button>

            <button className="auth-toggle" onClick={() => { setIsLogin(!isLogin); setError(''); setSuccess(''); }}>
              {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
