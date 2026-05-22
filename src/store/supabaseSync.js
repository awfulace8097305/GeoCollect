import { supabase } from '../supabase';

const SAVE_FIELDS = [
  'coins', 'inventory', 'collectedAt', 'colorMap', 'countryMastery', 'level', 'levelPoints', 'levelUpPoints',
  'geopassCredits', 'geoPoints', 'hasPurchasedGeoPoints', 'pendingFirstGeoPointPack',
  'randomWildcardPacksOpened', 'selectableWildcardPacksOpened', 'selectableWildcardPackUnlocked',
  'freeCountryPickAvailable', 'freeCountryPickClaimed', 'megaBundleLastOpenedMonth',
  'geopassTier', 'geopassClaimed',
  'exchangeTokens', 'wildcards', 'quizCategory', 'quizDifficulty',
  'packAlgo', 'mapRegion',
];

let channel = null;
let saveTimeout = null;

function buildGameState(state) {
  const data = {};
  for (const key of SAVE_FIELDS) {
    if (state[key] !== undefined) data[key] = state[key];
  }
  data.lastSaved = Date.now();
  return data;
}

/** Load user data from Supabase. Returns null for new users. */
export async function loadUserData(uid) {
  const { data, error } = await supabase
    .from('players')
    .select('game_state')
    .eq('id', uid)
    .maybeSingle();

  if (error) throw error;
  return data?.game_state ?? null;
}

/** Save current store state to Supabase (debounced). */
export function saveUserData(uid, state) {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    saveUserDataNow(uid, state).catch(console.error);
  }, 1000);
}

/** Subscribe to realtime updates (for multi-tab sync). Returns unsubscribe fn. */
export function subscribeUserData(uid, onData) {
  if (channel) supabase.removeChannel(channel);

  channel = supabase
    .channel(`player:${uid}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'players', filter: `id=eq.${uid}` },
      (payload) => {
        const nextState = payload.new?.game_state;
        if (nextState) onData(nextState);
      },
    )
    .subscribe();

  return () => {
    if (channel) {
      supabase.removeChannel(channel);
      channel = null;
    }
  };
}

/** Force immediate save. */
export async function saveUserDataNow(uid, state) {
  if (saveTimeout) clearTimeout(saveTimeout);

  const { error } = await supabase
    .from('players')
    .upsert({
      id: uid,
      game_state: buildGameState(state),
      updated_at: new Date().toISOString(),
    });

  if (error) throw error;
}
