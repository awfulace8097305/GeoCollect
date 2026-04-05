import { useState } from 'react';
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signInWithPopup, sendPasswordResetEmail,
  linkWithCredential, EmailAuthProvider
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';

export default function AuthView() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const fmtError = (err) => {
    const msg = err.code?.replace('auth/', '').replace(/-/g, ' ') || 'Something went wrong';
    return msg.charAt(0).toUpperCase() + msg.slice(1);
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Enter your email first');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setResetSent(true);
    } catch (err) {
      setError(fmtError(err));
    }
    setLoading(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isLogin) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (err) {
      // Email already used by Google — sign in with Google then link email/password
      if (err.code === 'auth/email-already-in-use') {
        try {
          const result = await signInWithPopup(auth, googleProvider);
          const credential = EmailAuthProvider.credential(email, password);
          await linkWithCredential(result.user, credential);
          return;
        } catch (linkErr) {
          if (linkErr.code === 'auth/provider-already-linked') {
            // Already linked, just sign in
            try { await signInWithEmailAndPassword(auth, email, password); return; } catch {}
          }
          setError('Sign in with Google first, then you can add a password');
          setLoading(false);
          return;
        }
      }
      setError(fmtError(err));
    }
    setLoading(false);
  };

  const handleGoogle = async () => {
    setError('');
    setLoading(true);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      // If user previously had email/password account, Google sign-in with same email
      // automatically merges under Firebase "One account per email" setting
      void result;
    } catch (err) {
      if (err.code === 'auth/popup-closed-by-user') { setLoading(false); return; }
      // Existing email/password account — link Google to it
      if (err.code === 'auth/account-exists-with-different-credential') {
        setError('This email has a password account. Log in with email first, then link Google.');
        setLoading(false);
        return;
      }
      setError(fmtError(err));
    }
    setLoading(false);
  };

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div className="auth-logo">🌍</div>
        <h1 className="auth-title">GeoCollect</h1>
        <p className="auth-subtitle">Collect every country in the world</p>

        <form onSubmit={handleSubmit} className="auth-form">
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
            required
            minLength={6}
          />
          {error && <div className="auth-error">{error}</div>}
          {resetSent && <div className="auth-success">Reset link sent! Check your inbox.</div>}
          <button type="submit" className="auth-btn-primary" disabled={loading}>
            {loading ? '...' : isLogin ? 'Log In' : 'Sign Up'}
          </button>
          {isLogin && (
            <button type="button" className="auth-forgot" onClick={handleForgotPassword} disabled={loading}>
              Forgot password?
            </button>
          )}
        </form>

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

        <button className="auth-toggle" onClick={() => { setIsLogin(!isLogin); setError(''); }}>
          {isLogin ? "Don't have an account? Sign up" : 'Already have an account? Log in'}
        </button>
      </div>
    </div>
  );
}
