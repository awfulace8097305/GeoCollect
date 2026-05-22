import Stripe from 'npm:stripe@18.4.0';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.58.0';
import { getSupabaseServiceRoleKey, getSupabaseUrl } from '../_shared/supabase-env.ts';

const stripeSecretKey = Deno.env.get('STRIPE_SECRET_KEY');
const stripeWebhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');
const supabaseUrl = getSupabaseUrl();
const supabaseServiceRoleKey = getSupabaseServiceRoleKey();

if (!stripeSecretKey || !stripeWebhookSecret) {
  throw new Error('Missing Stripe webhook environment variables.');
}

const stripe = new Stripe(stripeSecretKey, {
  apiVersion: '2026-02-25.clover',
});

const adminSupabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function grantGeoPoints(session: Stripe.Checkout.Session, userId: string) {
  const baseAmount = Number(session.metadata?.geopoints_amount || 0);
  if (!Number.isFinite(baseAmount) || baseAmount <= 0) return;

  const { data: existingGrant } = await adminSupabase
    .from('stripe_checkout_grants')
    .select('session_id')
    .eq('session_id', session.id)
    .maybeSingle();

  if (existingGrant) return;

  const { data: player } = await adminSupabase
    .from('players')
    .select('game_state')
    .eq('id', userId)
    .maybeSingle();

  const gameState = player?.game_state ?? {};
  const firstPurchase = !Boolean(gameState.hasPurchasedGeoPoints);
  const creditedAmount = firstPurchase ? baseAmount * 2 : baseAmount;
  const nextGameState = {
    ...gameState,
    geoPoints: Number(gameState.geoPoints || 0) + creditedAmount,
    hasPurchasedGeoPoints: true,
    pendingFirstGeoPointPack: Boolean(gameState.pendingFirstGeoPointPack) || firstPurchase,
    lastSaved: Date.now(),
  };

  await adminSupabase.from('players').upsert({
    id: userId,
    game_state: nextGameState,
    updated_at: new Date().toISOString(),
  });

  await adminSupabase.from('stripe_checkout_grants').insert({
    session_id: session.id,
    user_id: userId,
    purchase_type: 'geopoints',
    granted_payload: {
      baseAmount,
      creditedAmount,
      firstPurchase,
    },
  });
}

Deno.serve(async (request) => {
  try {
    const signature = request.headers.get('stripe-signature');
    if (!signature) {
      return new Response('Missing stripe signature.', { status: 400 });
    }

    const body = await request.text();
    const event = await stripe.webhooks.constructEventAsync(body, signature, stripeWebhookSecret);

    const { data: seenEvent } = await adminSupabase
      .from('stripe_event_log')
      .select('event_id')
      .eq('event_id', event.id)
      .maybeSingle();

    if (seenEvent) {
      return new Response('ok', { status: 200 });
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const userId = session.metadata?.user_id || session.client_reference_id;
      const isPaid = session.payment_status === 'paid';
      const purchaseType = session.metadata?.purchase_type || session.metadata?.entitlement;

      if (userId && isPaid) {
        if (purchaseType === 'geopoints') {
          await grantGeoPoints(session, userId);
        } else {
          await adminSupabase.from('player_entitlements').upsert({
            user_id: userId,
            geopass_plus_active: true,
            stripe_customer_id: typeof session.customer === 'string' ? session.customer : null,
            stripe_checkout_session_id: session.id,
            activated_at: new Date().toISOString(),
          });
        }
      }
    }

    await adminSupabase.from('stripe_event_log').insert({
      event_id: event.id,
      event_type: event.type,
    });

    return new Response('ok', { status: 200 });
  } catch (error) {
    return new Response(error instanceof Error ? error.message : 'Webhook error.', { status: 400 });
  }
});
