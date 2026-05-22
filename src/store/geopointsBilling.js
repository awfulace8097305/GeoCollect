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

export async function startGeoPointsCheckout(packageSize) {
  const successUrl = `${getSiteUrl()}/?checkout=success&purchase=geopoints&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = `${getSiteUrl()}/?checkout=cancel&purchase=geopoints`;

  const { data, error } = await supabase.functions.invoke('create-geopoints-checkout', {
    body: { packageSize, successUrl, cancelUrl },
  });

  if (error) throw await unwrapFunctionError(error);
  if (!data?.url) throw new Error('Missing checkout URL.');

  window.location.assign(data.url);
}

export async function confirmGeoPointsCheckout(sessionId) {
  const { data, error } = await supabase.functions.invoke('confirm-geopoints-checkout', {
    body: { sessionId },
  });

  if (error) throw await unwrapFunctionError(error);
  return data || { synced: false };
}
