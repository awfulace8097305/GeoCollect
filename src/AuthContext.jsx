import { createContext, useContext, useEffect, useState } from 'react';
import {
  logout,
  onAuthChange,
  sendPasswordReset,
  signInWithEmail,
  signInWithGoogle,
  signUpWithEmail,
  updatePassword,
} from './auth/supabaseAuthProvider';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = no user
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    return onAuthChange((u, event) => {
      setUser(u ?? null);
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      if (event === 'SIGNED_OUT') setPasswordRecovery(false);
    });
  }, []);

  const finishPasswordUpdate = async (password) => {
    await updatePassword(password);
    setPasswordRecovery(false);
  };

  return (
    <AuthContext.Provider value={{
      user,
      logout,
      passwordRecovery,
      sendPasswordReset,
      signInWithEmail,
      signInWithGoogle,
      signUpWithEmail,
      updatePassword: finishPasswordUpdate,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
