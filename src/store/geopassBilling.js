import { supabase } from '../supabase';

function getSiteUrl() {
  return import.meta.env.VITE_SITE_URL || window.location.origin;
}

async function unwrapFunctionError(error) {
  if (!error) return null;

  let message = error.message || 'Request failed.';
  const response = error.context;
  if (response && typeof response.json === 'function') {
    try {
      const payload = await response.json();
      if (payload?.error) {
        message = payload.error;
      }
    } catch {
      // Ignore JSON parsing issues and fall back to the original message.
    }
  }
  return new Error(message);
}

export async function fetchGeoPassEntitlement(userId) {
  if (!userId) return false;

  const { data, error } = await supabase
    .from('player_entitlements')
    .select('geopass_plus_active')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return Boolean(data?.geopass_plus_active);
}

export async function startGeoPassCheckout() {
  const successUrl = `${getSiteUrl()}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${getSiteUrl()}/?checkout=cancel`;

  const { data, error } = await supabase.functions.invoke('create-geopass-checkout', {
    body: { successUrl, cancelUrl },
  });

  if (error) throw await unwrapFunctionError(error);
  if (data?.alreadyActive) return { alreadyActive: true };
  if (!data?.url) throw new Error('Missing checkout URL.');

  window.location.assign(data.url);
  return { alreadyActive: false };
}

export async function confirmGeoPassCheckout(sessionId) {
  if (!sessionId) return false;

  const { data, error } = await supabase.functions.invoke('confirm-geopass-checkout', {
    body: { sessionId },
  });

  if (error) throw await unwrapFunctionError(error);
  return Boolean(data?.geopassPlusActive);
}
