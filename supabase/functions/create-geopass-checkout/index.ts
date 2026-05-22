import Stripe from 'npm:stripe@18.4.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { corsHeaders } from '../_shared/cors.ts';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '../_shared/supabase-env.ts';

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
const stripePriceId = Deno.env.get('STRIPE_GEOPASS_PLUS_PRICE_ID');
const supabaseUrl = getSupabaseUrl();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

if (!stripeSecretKey || !stripePriceId) {
  throw new Error('Missing Stripe environment variables for GeoPass checkout.');
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2026-02-25.clover',
});

const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);

function getAccessToken(authHeader: string | null) {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
}

async function ensureStripeCustomer(userId: string, email: string | null | undefined, customerId: string | null) {
  if (customerId) {
    try {
      await stripe.customers.retrieve(customerId);
      return customerId;
    } catch (error) {
      if (!(error instanceof Stripe.errors.StripeError) || error.code !== 'resource_missing') {
        throw error;
      }
    }
  }

  const customer = await stripe.customers.create({
    email: email ?? undefined,
    metadata: {
      user_id: userId,
    },
  });

  await adminSupabase.from('player_entitlements').upsert({
    user_id: userId,
    stripe_customer_id: customer.id,
  });

  return customer.id;
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = request.headers.get('Authorization');
    const accessToken = getAccessToken(authHeader);
    if (!accessToken) {
      return new Response(JSON.stringify({ error: 'Missing authorization header.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const {
      data: { user },
      error: userError,
    } = await adminSupabase.auth.getUser(accessToken);

    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized.' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const body = await request.json().catch(() => ({}));
    const successUrl = body?.successUrl;
    const cancelUrl = body?.cancelUrl;
    if (!successUrl || !cancelUrl) {
      return new Response(JSON.stringify({ error: 'Missing checkout redirect URLs.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: entitlement } = await adminSupabase
      .from('player_entitlements')
      .select('stripe_customer_id, geopass_plus_active')
      .eq('user_id', user.id)
      .maybeSingle();

    if (entitlement?.geopass_plus_active) {
      return new Response(JSON.stringify({ alreadyActive: true }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const customerId = await ensureStripeCustomer(user.id, user.email, entitlement?.stripe_customer_id ?? null);

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer: customerId,
      client_reference_id: user.id,
      success_url: successUrl,
      cancel_url: cancelUrl,
      locale: 'auto',
      adaptive_pricing: {
        enabled: true,
      },
      line_items: [{ price: stripePriceId, quantity: 1 }],
      allow_promotion_codes: true,
      metadata: {
        user_id: user.id,
        entitlement: 'geopass_plus',
      },
    });

    await adminSupabase.from('player_entitlements').upsert({
      user_id: user.id,
      stripe_customer_id: customerId,
      stripe_checkout_session_id: session.id,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error.' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
