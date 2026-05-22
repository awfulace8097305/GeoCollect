import Stripe from 'npm:stripe@18.4.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { corsHeaders } from '../_shared/cors.ts';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '../_shared/supabase-env.ts';

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
const supabaseUrl = getSupabaseUrl();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

if (!stripeSecretKey) {
  throw new Error('Missing STRIPE_SECRET_KEY for GeoPoints confirmation.');
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2026-02-25.clover',
});

const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getAccessToken(authHeader: string | null) {
  if (!authHeader) return null;
  const match = authHeader.match(/^Bearer\s+(.+)$/i);
  return match?.[1] ?? null;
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
    const sessionId = body?.sessionId;
    if (!sessionId) {
      return new Response(JSON.stringify({ error: 'Missing checkout session id.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const sessionUserId = session.metadata?.user_id || session.client_reference_id;
    const isPaid = session.payment_status === 'paid';

    if (!isPaid || sessionUserId !== user.id || session.metadata?.purchase_type !== 'geopoints') {
      return new Response(JSON.stringify({ synced: false }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    for (let attempt = 0; attempt < 10; attempt += 1) {
      const { data: grant } = await adminSupabase
        .from('stripe_checkout_grants')
        .select('granted_payload')
        .eq('session_id', session.id)
        .maybeSingle();

      if (grant) {
        const { data: player } = await adminSupabase
          .from('players')
          .select('game_state')
          .eq('id', user.id)
          .maybeSingle();

        return new Response(JSON.stringify({
          synced: true,
          geoPoints: player?.game_state?.geoPoints ?? 0,
          granted: grant.granted_payload ?? {},
        }), {
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      await wait(350);
    }

    return new Response(JSON.stringify({ synced: false }), {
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
