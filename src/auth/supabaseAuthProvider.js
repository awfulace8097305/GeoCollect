import { supabase } from '../supabase';

function toGameUser(user) {
  if (!user) return null;
  return {
    ...user,
    uid: user.id,
    email: user.email ?? null,
  };
}

function throwIfError(error) {
  if (error) throw error;
}

function getAuthRedirectUrl() {
  return import.meta.env.VITE_AUTH_REDIRECT_URL || window.location.origin;
}

export function onAuthChange(onUser) {
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    onUser(toGameUser(session?.user ?? null), event);
  });

  return () => subscription.unsubscribe();
}

export async function signInWithEmail(email, password) {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  throwIfError(error);
}

export async function signUpWithEmail(email, password) {
  const { data, error } = await supabase.auth.signUp({ email, password });
  throwIfError(error);
  return data;
}

export async function signInWithGoogle() {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getAuthRedirectUrl(),
      queryParams: { prompt: 'select_account' },
    },
  });
  throwIfError(error);
}

export async function sendPasswordReset(email) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: getAuthRedirectUrl(),
  });
  throwIfError(error);
}

export async function logout() {
  const { error } = await supabase.auth.signOut();
  throwIfError(error);
}

export async function updatePassword(password) {
  const { error } = await supabase.auth.updateUser({ password });
  throwIfError(error);
}
