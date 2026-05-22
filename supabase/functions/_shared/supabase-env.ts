function getDefaultKeyFromJson(envName: string) {
  const raw = Deno.env.get(envName);
  if (!raw) return null;

  try {
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed.default || Object.values(parsed)[0] || null;
  } catch {
    return null;
  }
}

export function getSupabaseUrl() {
  const value = Deno.env.get('SUPABASE_URL');
  if (!value) {
    throw new Error('Missing SUPABASE_URL.');
  }
  return value;
}

export function getSupabasePublishableKey() {
  const value = Deno.env.get('SUPABASE_ANON_KEY') || getDefaultKeyFromJson('SUPABASE_PUBLISHABLE_KEYS');
  if (!value) {
    throw new Error('Missing Supabase publishable key.');
  }
  return value;
}

export function getSupabaseServiceRoleKey() {
  const value = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || getDefaultKeyFromJson('SUPABASE_SECRET_KEYS');
  if (!value) {
    throw new Error('Missing Supabase service role key.');
  }
  return value;
}
