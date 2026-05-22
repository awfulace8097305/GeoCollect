// src/data/geopass-rewards.js

// Desirable countries ranked by appeal (excludes exchange-exclusive: brazil, chad, uae, china, japan)
// Ordered best → least so we always prioritize the top ones
export const SPECIAL_PICK_POOL = [
  'france', 'united_states', 'united_kingdom', 'italy', 'germany',
  'australia', 'canada', 'spain', 'south_korea', 'switzerland',
  'greece', 'norway', 'sweden', 'new_zealand', 'netherlands',
  'portugal', 'argentina', 'mexico', 'india', 'turkey',
  'egypt', 'russia', 'thailand', 'south_africa', 'indonesia',
  'colombia', 'peru', 'iceland', 'ireland', 'austria',
];

// Returns 3 country IDs based on season + user inventory
// Prioritizes better (higher-ranked) unowned countries
// Allows duplicates only if ≤2 unowned remain in pool
export function getSeasonSpecialPick(seasonKey, inventory = {}) {
  const ownedSet = new Set(
    Object.keys(inventory).filter(id => inventory[id] > 0)
  );

  const unowned = SPECIAL_PICK_POOL.filter(id => !ownedSet.has(id));

  // If 3+ unowned, pick from unowned (prioritizing top-ranked)
  // Take the top 10 unowned, then use month seed to shuffle and pick 3
  // This keeps it rotating but still weighted toward the best
  let pickPool;
  if (unowned.length > 2) {
    pickPool = unowned.slice(0, Math.min(10, unowned.length));
  } else {
    // 2 or fewer unowned — allow duplicates from the full pool
    pickPool = [...unowned, ...SPECIAL_PICK_POOL.filter(id => !unowned.includes(id))];
    pickPool = pickPool.slice(0, 10);
  }

  // Deterministic shuffle using season key
  let hash = 0;
  for (let i = 0; i < seasonKey.length; i++) {
    hash = ((hash << 5) - hash + seasonKey.charCodeAt(i)) | 0;
  }
  hash = Math.abs(hash);

  const shuffled = [...pickPool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = (hash + i * 31) % (i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, 3);
}

// Returns "YYYY-MM" string for the current month
export function getCurrentSeasonKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export const GEOPASS_REWARDS = [
  {
    tier: 1,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'coins', amount: 80 },
  },
  {
    tier: 2,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'exchangeTokens', amount: 8 },
  },
  {
    tier: 3,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'coins', amount: 100 },
  },
  {
    tier: 4,
    free: { type: 'levelPoints', amount: 100 },
    plus: { type: 'levelPoints', amount: 250 },
  },
  {
    tier: 5,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'wildcard', wildcard: 'fiftyFifty' },
  },
  {
    tier: 6,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'geoPoints', amount: 10 },
  },
  {
    tier: 7,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'exchangeTokens', amount: 10 },
  },
  {
    tier: 8,
    free: { type: 'wildcard', wildcard: 'fiftyFifty' },
    plus: { type: 'coins', amount: 150 },
  },
  {
    tier: 9,
    free: { type: 'levelUpPoints', amount: 80 },
    plus: { type: 'levelUpPoints', amount: 180 },
  },
  {
    tier: 10,
    free: { type: 'coins', amount: 100 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 11,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'exchangeTokens', amount: 12 },
  },
  {
    tier: 12,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'geoPoints', amount: 10 },
  },
  {
    tier: 13,
    free: { type: 'levelPoints', amount: 150 },
    plus: { type: 'wildcard', wildcard: 'regionReveal' },
  },
  {
    tier: 14,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'coins', amount: 80 },
  },
  {
    tier: 15,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'specialPick', options: ['france', 'united_kingdom', 'united_states'] },
  },
  {
    tier: 16,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 17,
    free: { type: 'wildcard', wildcard: 'regionReveal' },
    plus: { type: 'coins', amount: 150 },
  },
  {
    tier: 18,
    free: { type: 'levelPoints', amount: 200 },
    plus: { type: 'exchangeTokens', amount: 10 },
  },
  {
    tier: 19,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'coins', amount: 80 },
  },
  {
    tier: 20,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'wildcard', wildcard: 'timeFreeze' },
  },
  {
    tier: 21,
    free: { type: 'coins', amount: 100 },
    plus: { type: 'coins', amount: 250 },
  },
  {
    tier: 22,
    free: { type: 'geopassCredits', amount: 50 },
    plus: { type: 'geopassCredits', amount: 100 },
  },
  {
    tier: 23,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'geoPoints', amount: 10 },
  },
  {
    tier: 24,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'coins', amount: 120 },
  },
  {
    tier: 25,
    free: { type: 'countryPack' },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 26,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'wildcard', wildcard: 'skip' },
  },
  {
    tier: 27,
    free: { type: 'levelPoints', amount: 100 },
    plus: { type: 'levelPoints', amount: 300 },
  },
  {
    tier: 28,
    free: { type: 'wildcard', wildcard: 'timeFreeze' },
    plus: { type: 'coins', amount: 200 },
  },
  {
    tier: 29,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'exchangeTokens', amount: 10 },
  },
  {
    tier: 30,
    free: { type: 'exchangeTokens', amount: 10 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 31,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'geoPoints', amount: 20 },
  },
  {
    tier: 32,
    free: { type: 'levelUpPoints', amount: 120 },
    plus: { type: 'wildcard', wildcard: 'fiftyFifty' },
  },
  {
    tier: 33,
    free: { type: 'coins', amount: 150 },
    plus: { type: 'coins', amount: 400 },
  },
  {
    tier: 34,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'exchangeTokens', amount: 15 },
  },
  {
    tier: 35,
    free: { type: 'wildcard', wildcard: 'skip' },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 36,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'coins', amount: 80 },
  },
  {
    tier: 37,
    free: { type: 'levelPoints', amount: 100 },
    plus: { type: 'levelPoints', amount: 250 },
  },
  {
    tier: 38,
    free: { type: 'geopassCredits', amount: 50 },
    plus: { type: 'wildcard', wildcard: 'regionReveal' },
  },
  {
    tier: 39,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'exchangeTokens', amount: 10 },
  },
  {
    tier: 40,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 41,
    free: { type: 'coins', amount: 100 },
    plus: { type: 'coins', amount: 250 },
  },
  {
    tier: 42,
    free: { type: 'levelPoints', amount: 150 },
    plus: { type: 'levelPoints', amount: 400 },
  },
  {
    tier: 43,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'wildcard', wildcard: 'timeFreeze' },
  },
  {
    tier: 44,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'geoPoints', amount: 20 },
  },
  {
    tier: 45,
    free: { type: 'wildcard', wildcard: 'fiftyFifty' },
    plus: { type: 'exchangeTokens', amount: 15 },
  },
  {
    tier: 46,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 47,
    free: { type: 'levelUpPoints', amount: 200 },
    plus: { type: 'levelUpPoints', amount: 500 },
  },
  {
    tier: 48,
    free: { type: 'coins', amount: 200 },
    plus: { type: 'coins', amount: 500 },
  },
  {
    tier: 49,
    free: { type: 'exchangeTokens', amount: 10 },
    plus: { type: 'wildcard', wildcard: 'skip' },
  },
  {
    tier: 50,
    free: { type: 'countryPack' },
    plus: { type: 'levelUp', levels: 3 },
  },
  {
    tier: 51,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'countryPick' },
  },
  {
    tier: 52,
    free: { type: 'geopassCredits', amount: 100 },
    plus: { type: 'geopassCredits', amount: 200 },
  },
  {
    tier: 53,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'exchangeTokens', amount: 12 },
  },
  {
    tier: 54,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'coins', amount: 100 },
  },
  {
    tier: 55,
    free: { type: 'levelPoints', amount: 200 },
    plus: { type: 'wildcard', wildcard: 'regionReveal' },
  },
  {
    tier: 56,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'geoPoints', amount: 20 },
  },
  {
    tier: 57,
    free: { type: 'wildcard', wildcard: 'regionReveal' },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 58,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'exchangeTokens', amount: 10 },
  },
  {
    tier: 59,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'coins', amount: 150 },
  },
  {
    tier: 60,
    free: { type: 'exchangeTokens', amount: 15 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 61,
    free: { type: 'coins', amount: 100 },
    plus: { type: 'coins', amount: 300 },
  },
  {
    tier: 62,
    free: { type: 'levelPoints', amount: 100 },
    plus: { type: 'wildcard', wildcard: 'fiftyFifty' },
  },
  {
    tier: 63,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'exchangeTokens', amount: 8 },
  },
  {
    tier: 64,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'geoPoints', amount: 30 },
  },
  {
    tier: 65,
    free: { type: 'wildcard', wildcard: 'skip' },
    plus: { type: 'wildcard', wildcard: 'skip' },
  },
  {
    tier: 66,
    free: { type: 'coins', amount: 150 },
    plus: { type: 'coins', amount: 400 },
  },
  {
    tier: 67,
    free: { type: 'levelUpPoints', amount: 250 },
    plus: { type: 'levelUpPoints', amount: 600 },
  },
  {
    tier: 68,
    free: { type: 'geopassCredits', amount: 50 },
    plus: { type: 'geopassCredits', amount: 100 },
  },
  {
    tier: 69,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'wildcard', wildcard: 'timeFreeze' },
  },
  {
    tier: 70,
    free: { type: 'exchangeTokens', amount: 10 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 71,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'coins', amount: 150 },
  },
  {
    tier: 72,
    free: { type: 'levelPoints', amount: 200 },
    plus: { type: 'exchangeTokens', amount: 15 },
  },
  {
    tier: 73,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'geoPoints', amount: 30 },
  },
  {
    tier: 74,
    free: { type: 'exchangeTokens', amount: 3 },
    plus: { type: 'wildcard', wildcard: 'regionReveal' },
  },
  {
    tier: 75,
    free: { type: 'countryPack' },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 76,
    free: { type: 'coins', amount: 200 },
    plus: { type: 'coins', amount: 500 },
  },
  {
    tier: 77,
    free: { type: 'wildcard', wildcard: 'timeFreeze' },
    plus: { type: 'exchangeTokens', amount: 15 },
  },
  {
    tier: 78,
    free: { type: 'levelPoints', amount: 100 },
    plus: { type: 'levelPoints', amount: 300 },
  },
  {
    tier: 79,
    free: { type: 'coins', amount: 40 },
    plus: { type: 'geoPoints', amount: 30 },
  },
  {
    tier: 80,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 81,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'wildcard', wildcard: 'fiftyFifty' },
  },
  {
    tier: 82,
    free: { type: 'levelPoints', amount: 500 },
    plus: { type: 'levelPoints', amount: 1200 },
  },
  {
    tier: 83,
    free: { type: 'coins', amount: 100 },
    plus: { type: 'coins', amount: 300 },
  },
  {
    tier: 84,
    free: { type: 'geopassCredits', amount: 100 },
    plus: { type: 'geopassCredits', amount: 200 },
  },
  {
    tier: 85,
    free: { type: 'exchangeTokens', amount: 10 },
    plus: { type: 'exchangeTokens', amount: 25 },
  },
  {
    tier: 86,
    free: { type: 'coins', amount: 30 },
    plus: { type: 'levelUp', levels: 1 },
  },
  {
    tier: 87,
    free: { type: 'wildcard', wildcard: 'fiftyFifty' },
    plus: { type: 'wildcard', wildcard: 'skip' },
  },
  {
    tier: 88,
    free: { type: 'levelUpPoints', amount: 160 },
    plus: { type: 'geoPoints', amount: 40 },
  },
  {
    tier: 89,
    free: { type: 'coins', amount: 50 },
    plus: { type: 'exchangeTokens', amount: 15 },
  },
  {
    tier: 90,
    free: { type: 'exchangeTokens', amount: 5 },
    plus: { type: 'countryPack' },
  },
  {
    tier: 91,
    free: { type: 'coins', amount: 500 },
    plus: { type: 'coins', amount: 1200 },
  },
  {
    tier: 92,
    free: { type: 'levelPoints', amount: 500 },
    plus: { type: 'wildcard', wildcard: 'timeFreeze' },
  },
  {
    tier: 93,
    free: { type: 'coins', amount: 150 },
    plus: { type: 'geoPoints', amount: 40 },
  },
  {
    tier: 94,
    free: { type: 'exchangeTokens', amount: 15 },
    plus: { type: 'exchangeTokens', amount: 30 },
  },
  {
    tier: 95,
    free: { type: 'wildcard', wildcard: 'skip' },
    plus: { type: 'wildcard', wildcard: 'regionReveal' },
  },
  {
    tier: 96,
    free: { type: 'coins', amount: 500 },
    plus: { type: 'coins', amount: 1500 },
  },
  {
    tier: 97,
    free: { type: 'levelPoints', amount: 500 },
    plus: { type: 'levelPoints', amount: 1500 },
  },
  {
    tier: 98,
    free: { type: 'coins', amount: 200 },
    plus: { type: 'wildcard', wildcard: 'fiftyFifty' },
  },
  {
    tier: 99,
    free: { type: 'exchangeTokens', amount: 10 },
    plus: { type: 'exchangeTokens', amount: 25 },
  },
  {
    tier: 100,
    free: { type: 'countryPick' },
    plus: { type: 'levelUp', levels: 3 },
  },
];
