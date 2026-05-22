import Stripe from 'npm:stripe@18.4.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { corsHeaders } from '../_shared/cors.ts';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '../_shared/supabase-env.ts';

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
const supabaseUrl = getSupabaseUrl();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

const PRICE_IDS: Record<string, string | undefined> = {
  '100': Deno.env.get('STRIPE_GEOPOINTS_100_PRICE_ID'),
  '200': Deno.env.get('STRIPE_GEOPOINTS_200_PRICE_ID'),
  '500': Deno.env.get('STRIPE_GEOPOINTS_500_PRICE_ID'),
  '1000': Deno.env.get('STRIPE_GEOPOINTS_1000_PRICE_ID'),
  '2000': Deno.env.get('STRIPE_GEOPOINTS_2000_PRICE_ID'),
};

if (!stripeSecretKey) {
  throw new Error('Missing STRIPE_SECRET_KEY for GeoPoints checkout.');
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
    const packageSize = String(body?.packageSize ?? '');
    const successUrl = body?.successUrl;
    const cancelUrl = body?.cancelUrl;
    const stripePriceId = PRICE_IDS[packageSize];

    if (!stripePriceId) {
      return new Response(JSON.stringify({ error: 'Unknown GeoPoints package.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!successUrl || !cancelUrl) {
      return new Response(JSON.stringify({ error: 'Missing checkout redirect URLs.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { data: entitlement } = await adminSupabase
      .from('player_entitlements')
      .select('stripe_customer_id')
      .eq('user_id', user.id)
      .maybeSingle();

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
        purchase_type: 'geopoints',
        geopoints_amount: packageSize,
      },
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
