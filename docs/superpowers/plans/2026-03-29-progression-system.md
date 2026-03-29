# GeoCollect Progression System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add leveling, GeoPass, packs, inventory, exchange tokens, wildcards, quiz categories/difficulty/timer, and country exchanges to GeoCollect.

**Architecture:** The gameStore.js is the single source of truth for all state. New data files define static configs (GeoPass rewards, quiz pools, exchange recipes). New view components render each system as overlay panels. Inventory replaces collectedCountries as the source of truth for country ownership.

**Tech Stack:** React 19, Zustand 5 (with persist middleware), D3 for map, Vite dev server.

---

### Task 1: Data Files — Quiz Pools, Exchange Recipes, GeoPass Rewards

Create the three static data files that all other systems depend on.

**Files:**
- Create: `src/data/quiz-pools.js`
- Create: `src/data/exchange-recipes.js`
- Create: `src/data/geopass-rewards.js`

- [ ] **Step 1: Create quiz-pools.js**

```javascript
// src/data/quiz-pools.js
// Country IDs grouped by difficulty tier

export const EASY_COUNTRIES = [
  'united_states', 'united_kingdom', 'france', 'germany', 'japan', 'china',
  'india', 'brazil', 'australia', 'canada', 'russia', 'italy', 'spain',
  'mexico', 'egypt', 'south_korea', 'turkey', 'saudi_arabia', 'argentina',
  'south_africa', 'nigeria', 'kenya', 'thailand', 'indonesia', 'sweden',
  'norway', 'switzerland', 'netherlands', 'portugal', 'greece', 'poland',
  'israel', 'new_zealand', 'colombia', 'chile', 'cuba', 'jamaica',
  'ireland', 'denmark', 'finland',
];

// Normal = easy + these
export const NORMAL_ADDITIONS = [
  'eswatini', 'namibia', 'botswana', 'zimbabwe', 'mozambique', 'malawi',
  'zambia', 'tanzania', 'rwanda', 'uganda', 'ethiopia', 'angola',
  'dr_congo', 'cameroon', 'ghana', 'ivory_coast', 'senegal', 'morocco',
  'algeria', 'tunisia', 'libya', 'belgium', 'austria', 'czech_republic',
  'hungary', 'romania', 'ukraine', 'croatia', 'serbia', 'bulgaria',
  'lebanon', 'jordan', 'iraq', 'kuwait', 'qatar', 'united_arab_emirates',
  'oman', 'iran', 'pakistan', 'bangladesh', 'sri_lanka', 'nepal',
  'vietnam', 'cambodia', 'malaysia', 'philippines', 'myanmar',
  'mongolia', 'kazakhstan', 'peru', 'ecuador', 'bolivia', 'uruguay',
  'venezuela', 'panama', 'costa_rica', 'dominican_republic',
];

export const NORMAL_COUNTRIES = [...EASY_COUNTRIES, ...NORMAL_ADDITIONS];
// Hard = all countries (no filter needed)
```

- [ ] **Step 2: Create exchange-recipes.js**

```javascript
// src/data/exchange-recipes.js
export const EXCHANGE_EXCLUSIVE_IDS = ['brazil', 'chad', 'united_arab_emirates', 'china', 'japan'];

export const EXCHANGE_RECIPES = [
  {
    id: 'brazil',
    countryId: 'brazil',
    name: 'Brazil',
    flag: '🇧🇷',
    countriesNeeded: 3,
    coinsNeeded: 2000,
    tokensNeeded: 50,
  },
  {
    id: 'chad',
    countryId: 'chad',
    name: 'Chad',
    flag: '🇹🇩',
    countriesNeeded: 2,
    coinsNeeded: 1500,
    tokensNeeded: 30,
  },
  {
    id: 'uae',
    countryId: 'united_arab_emirates',
    name: 'UAE',
    flag: '🇦🇪',
    countriesNeeded: 4,
    coinsNeeded: 3000,
    tokensNeeded: 60,
  },
  {
    id: 'china',
    countryId: 'china',
    name: 'China',
    flag: '🇨🇳',
    countriesNeeded: 5,
    coinsNeeded: 4000,
    tokensNeeded: 80,
  },
  {
    id: 'japan',
    countryId: 'japan',
    name: 'Japan',
    flag: '🇯🇵',
    countriesNeeded: 5,
    coinsNeeded: 5000,
    tokensNeeded: 100,
  },
];
```

- [ ] **Step 3: Create geopass-rewards.js**

This file defines all 100 tiers with free and plus rewards. Reward types:
- `{ type: 'coins', amount: N }`
- `{ type: 'exchangeTokens', amount: N }`
- `{ type: 'levelPoints', amount: N }`
- `{ type: 'geopassCredits', amount: N }`
- `{ type: 'wildcard', wildcard: 'fiftyFifty'|'regionReveal'|'timeFreeze'|'skip' }`
- `{ type: 'countryPack' }`
- `{ type: 'countryPick' }` (pick 1 of 3 random)
- `{ type: 'specialPick', options: ['france', 'united_kingdom', 'united_states'] }`
- `{ type: 'levelUp', levels: N }`

Generate a full 100-tier array. Each tier is `{ tier: N, free: reward, plus: reward|null }`. Distribute rewards per the spec:
- Free track: ~25 small coin tiers, ~8 medium coin, ~3 large coin, ~15 small token, ~5 medium token, ~10 small LP, ~5 medium LP, ~5 geopass credit, ~8 wildcard, country packs at 25/50/75/100, country pick at 100
- Plus track: higher amounts, instant level-ups at ~5 tiers, gain-3-levels at 50 and 100, special France/UK/USA pick at tier 15, extra country packs at 10/30/40/60/70/80/90, extra country pick at 50

The full generated array should be written out in the file (not computed at runtime — static data).

- [ ] **Step 4: Commit**

```bash
git add src/data/quiz-pools.js src/data/exchange-recipes.js src/data/geopass-rewards.js
git commit -m "feat: add static data files for quiz pools, exchanges, and GeoPass rewards"
```

---

### Task 2: Rewrite gameStore.js — New State, Inventory, Levels, All Actions

This is the core task. Rewrite the store to add all new state and actions while preserving existing functionality (color assignment, question generation, adjacency map, flag colors).

**Files:**
- Modify: `src/store/gameStore.js`

- [ ] **Step 1: Add imports for new data files**

At the top of gameStore.js, after the existing import:
```javascript
import { EASY_COUNTRIES, NORMAL_COUNTRIES } from '../data/quiz-pools.js';
import { EXCHANGE_RECIPES, EXCHANGE_EXCLUSIVE_IDS } from '../data/exchange-recipes.js';
import { GEOPASS_REWARDS } from '../data/geopass-rewards.js';
```

- [ ] **Step 2: Add helper — LP required for level**

After the `COINS_PER_CORRECT` constant:
```javascript
const LP_PER_CORRECT = 60;
const CREDITS_PER_CORRECT = 30;
const PACK_COST = 1000;
const TOKEN_REDEEM_COST = 100;
const SELL_TOKEN_REWARD = 5;

function lpRequiredForLevel(level) {
  return 300 + level * 100;
}
```

- [ ] **Step 3: Replace state shape in the create() call**

Replace the state object inside `create(persist(...))`. Keep the existing `setView` action signature. The new initial state:

```javascript
coins: 0,
inventory: {},        // { countryId: quantity }
colorMap: {},
level: 0,
levelPoints: 0,
geopassCredits: 0,
geopassTier: 0,
geopassPlusActive: false,
geopassClaimed: { free: [], plus: [] },
exchangeTokens: 0,
wildcards: { fiftyFifty: 0, regionReveal: 0, timeFreeze: 0, skip: 0 },
quizCategory: 'general',
quizDifficulty: 'normal',
currentView: 'dashboard',
selectedCountry: null,
quizState: null,
```

Remove `collectedCountries: []` and `currentRegionIndex: 0`.

- [ ] **Step 4: Add derived getter for collectedCountries**

Add a getter that computes collected countries from inventory. This needs to be used everywhere that previously used the `collectedCountries` array. Add it as a computed property:

```javascript
getCollectedCountries: () => {
  const inv = get().inventory;
  return Object.keys(inv).filter(id => inv[id] > 0);
},
```

- [ ] **Step 5: Replace buyCountry with inventory-based actions**

Remove the old `buyCountry` action. Add these new actions:

```javascript
addToInventory: (countryId, quantity = 1) => {
  const state = get();
  const newInv = { ...state.inventory };
  newInv[countryId] = (newInv[countryId] || 0) + quantity;
  const newColorMap = { ...state.colorMap };
  if (!newColorMap[countryId]) {
    newColorMap[countryId] = assignColor(countryId, newColorMap);
  }
  return set({ inventory: newInv, colorMap: newColorMap });
},

removeFromInventory: (countryId, quantity = 1) => {
  const state = get();
  const newInv = { ...state.inventory };
  const current = newInv[countryId] || 0;
  const newQty = Math.max(0, current - quantity);
  if (newQty === 0) {
    delete newInv[countryId];
    const newColorMap = { ...state.colorMap };
    delete newColorMap[countryId];
    return set({ inventory: newInv, colorMap: newColorMap });
  }
  newInv[countryId] = newQty;
  return set({ inventory: newInv });
},

sellCountry: (countryId) => {
  const state = get();
  const current = state.inventory[countryId] || 0;
  if (current <= 0) return;
  const newInv = { ...state.inventory };
  const newQty = current - 1;
  const updates = { exchangeTokens: state.exchangeTokens + SELL_TOKEN_REWARD };
  if (newQty === 0) {
    delete newInv[countryId];
    const newColorMap = { ...state.colorMap };
    delete newColorMap[countryId];
    updates.colorMap = newColorMap;
  } else {
    newInv[countryId] = newQty;
  }
  updates.inventory = newInv;
  return set(updates);
},
```

- [ ] **Step 6: Add level points action with multi-level-up handling**

```javascript
addLevelPoints: (amount) => {
  const state = get();
  let lp = state.levelPoints + amount;
  let level = state.level;
  let coins = state.coins;
  const rewards = []; // track level-up rewards to show

  let required = lpRequiredForLevel(level);
  while (lp >= required) {
    lp -= required;
    level++;
    coins += 50;
    rewards.push({ type: 'levelUp', level });

    if (level % 100 === 0) {
      rewards.push({ type: 'countryPick', level });
    } else if (level % 10 === 0) {
      rewards.push({ type: 'countryPack', level });
    }
    required = lpRequiredForLevel(level);
  }

  set({ levelPoints: lp, level, coins });
  return rewards;
},

gainLevels: (count) => {
  const state = get();
  let level = state.level;
  let coins = state.coins;
  for (let i = 0; i < count; i++) {
    level++;
    coins += 50;
  }
  set({ level, coins, levelPoints: 0 });
},
```

- [ ] **Step 7: Add pack opening action**

```javascript
openPack: (region) => {
  const state = get();
  if (state.coins < PACK_COST) return null;

  const roll = Math.random();
  let result;

  if (roll < 0.35) {
    const amount = Math.floor(Math.random() * 31) + 20; // 20-50
    result = { type: 'coins', amount };
  } else if (roll < 0.60) {
    const amount = Math.floor(Math.random() * 6) + 3; // 3-8
    result = { type: 'exchangeTokens', amount };
  } else if (roll < 0.80) {
    const amount = Math.floor(Math.random() * 51) + 50; // 50-100
    result = { type: 'geopassCredits', amount };
  } else if (roll < 0.90) {
    const amount = Math.floor(Math.random() * 101) + 100; // 100-200
    result = { type: 'levelPoints', amount };
  } else if (roll < 0.97) {
    const types = ['fiftyFifty', 'regionReveal', 'timeFreeze', 'skip'];
    result = { type: 'wildcard', wildcard: types[Math.floor(Math.random() * types.length)] };
  } else {
    // Country drop
    const pool = region === 'general'
      ? countriesData.countries.filter(c => !EXCHANGE_EXCLUSIVE_IDS.includes(c.id))
      : countriesData.countries.filter(c => c.region === region && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id));
    if (pool.length === 0) {
      result = { type: 'coins', amount: 50 };
    } else {
      const country = pool[Math.floor(Math.random() * pool.length)];
      const isDuplicate = (state.inventory[country.id] || 0) > 0;
      result = { type: 'country', countryId: country.id, name: country.name, flag: country.flag, isDuplicate };
    }
  }

  // Apply result
  const updates = { coins: state.coins - PACK_COST };
  switch (result.type) {
    case 'coins': updates.coins += result.amount; break;
    case 'exchangeTokens': updates.exchangeTokens = state.exchangeTokens + result.amount; break;
    case 'geopassCredits': updates.geopassCredits = state.geopassCredits + result.amount; break;
    case 'levelPoints': {
      set(updates);
      get().addLevelPoints(result.amount);
      return result;
    }
    case 'wildcard': {
      const wc = { ...state.wildcards };
      wc[result.wildcard] = (wc[result.wildcard] || 0) + 1;
      updates.wildcards = wc;
      break;
    }
    case 'country': {
      const newInv = { ...state.inventory };
      newInv[result.countryId] = (newInv[result.countryId] || 0) + 1;
      updates.inventory = newInv;
      if (!state.colorMap[result.countryId]) {
        const newColorMap = { ...state.colorMap };
        newColorMap[result.countryId] = assignColor(result.countryId, newColorMap);
        updates.colorMap = newColorMap;
      }
      break;
    }
  }
  set(updates);
  return result;
},
```

- [ ] **Step 8: Add exchange, token redeem, and GeoPass actions**

```javascript
executeExchange: (recipeId, sacrificeIds) => {
  const state = get();
  const recipe = EXCHANGE_RECIPES.find(r => r.id === recipeId);
  if (!recipe) return false;
  if (state.coins < recipe.coinsNeeded) return false;
  if (state.exchangeTokens < recipe.tokensNeeded) return false;
  if (sacrificeIds.length !== recipe.countriesNeeded) return false;

  const newInv = { ...state.inventory };
  const newColorMap = { ...state.colorMap };
  for (const sid of sacrificeIds) {
    if (!newInv[sid] || newInv[sid] <= 0) return false;
    newInv[sid]--;
    if (newInv[sid] === 0) {
      delete newInv[sid];
      delete newColorMap[sid];
    }
  }
  // Add the exchange country
  newInv[recipe.countryId] = (newInv[recipe.countryId] || 0) + 1;
  if (!newColorMap[recipe.countryId]) {
    newColorMap[recipe.countryId] = assignColor(recipe.countryId, newColorMap);
  }

  set({
    coins: state.coins - recipe.coinsNeeded,
    exchangeTokens: state.exchangeTokens - recipe.tokensNeeded,
    inventory: newInv,
    colorMap: newColorMap,
  });
  return true;
},

redeemTokens: (countryId) => {
  const state = get();
  if (state.exchangeTokens < TOKEN_REDEEM_COST) return false;
  if (EXCHANGE_EXCLUSIVE_IDS.includes(countryId)) return false;
  const newInv = { ...state.inventory };
  newInv[countryId] = (newInv[countryId] || 0) + 1;
  const newColorMap = { ...state.colorMap };
  if (!newColorMap[countryId]) {
    newColorMap[countryId] = assignColor(countryId, newColorMap);
  }
  set({
    exchangeTokens: state.exchangeTokens - TOKEN_REDEEM_COST,
    inventory: newInv,
    colorMap: newColorMap,
  });
  return true;
},

unlockGeopassTier: () => {
  const state = get();
  if (state.geopassCredits < 300) return false;
  if (state.geopassTier >= 100) return false;
  set({ geopassCredits: state.geopassCredits - 300, geopassTier: state.geopassTier + 1 });
  return true;
},

claimGeopassReward: (tier, track) => {
  const state = get();
  if (tier > state.geopassTier) return null;
  const claimed = state.geopassClaimed;
  if (track === 'free' && claimed.free.includes(tier)) return null;
  if (track === 'plus' && claimed.plus.includes(tier)) return null;
  if (track === 'plus' && !state.geopassPlusActive) return null;

  const tierData = GEOPASS_REWARDS[tier - 1];
  if (!tierData) return null;
  const reward = track === 'free' ? tierData.free : tierData.plus;
  if (!reward) return null;

  const newClaimed = {
    free: [...claimed.free],
    plus: [...claimed.plus],
  };
  newClaimed[track].push(tier);

  // Apply reward (same switch logic as pack, plus levelUp and specialPick types)
  const updates = { geopassClaimed: newClaimed };
  switch (reward.type) {
    case 'coins': updates.coins = state.coins + reward.amount; break;
    case 'exchangeTokens': updates.exchangeTokens = state.exchangeTokens + reward.amount; break;
    case 'geopassCredits': updates.geopassCredits = state.geopassCredits + reward.amount; break;
    case 'wildcard': {
      const wc = { ...state.wildcards };
      wc[reward.wildcard] = (wc[reward.wildcard] || 0) + 1;
      updates.wildcards = wc;
      break;
    }
    case 'levelPoints': {
      set(updates);
      get().addLevelPoints(reward.amount);
      return reward;
    }
    case 'levelUp': {
      set(updates);
      get().gainLevels(reward.levels);
      return reward;
    }
    case 'countryPack':
    case 'countryPick':
    case 'specialPick':
      // These return the reward object — the UI handles showing the pick modal
      set(updates);
      return reward;
  }
  set(updates);
  return reward;
},

toggleGeopassPlus: () => set(s => ({ geopassPlusActive: !s.geopassPlusActive })),
setQuizCategory: (cat) => set({ quizCategory: cat }),
setQuizDifficulty: (diff) => set({ quizDifficulty: diff }),
```

- [ ] **Step 9: Add wildcard action**

```javascript
useWildcard: (type) => {
  const state = get();
  if (!state.wildcards[type] || state.wildcards[type] <= 0) return false;
  if (!state.quizState || state.quizState.isGameOver) return false;

  const wc = { ...state.wildcards };
  wc[type]--;
  const updates = { wildcards: wc };

  const qs = { ...state.quizState };

  switch (type) {
    case 'fiftyFifty': {
      const correct = qs.currentQuestion.correctIndex;
      const wrongIndices = [0, 1, 2, 3].filter(i => i !== correct);
      // Shuffle and take 2 to eliminate
      const shuffled = wrongIndices.sort(() => Math.random() - 0.5);
      qs.eliminatedOptions = shuffled.slice(0, 2);
      break;
    }
    case 'regionReveal': {
      const country = countriesData.countries.find(c => c.name === qs.currentQuestion.options[qs.currentQuestion.correctIndex]);
      qs.revealedRegion = country?.region || null;
      break;
    }
    case 'timeFreeze': {
      qs.timerFrozen = true;
      break;
    }
    case 'skip': {
      // Skip = auto-correct, award all rewards
      const newScore = qs.score + 1;
      const newQuestion = generateQuestion(state.quizCategory, state.quizDifficulty);
      updates.quizState = {
        ...qs,
        score: newScore,
        questionIndex: qs.questionIndex + 1,
        currentQuestion: newQuestion,
        lastAnswer: null,
        eliminatedOptions: [],
        revealedRegion: null,
        timerFrozen: false,
      };
      set(updates);
      return true;
    }
  }

  updates.quizState = qs;
  set(updates);
  return true;
},
```

- [ ] **Step 10: Update answerQuestion to award LP and credits**

Modify the `answerQuestion` action. On correct:
```javascript
if (isCorrect) {
  const newScore = score + 1;
  const newQuestion = generateQuestion(get().quizCategory, get().quizDifficulty);
  set({
    quizState: {
      ...state.quizState,
      score: newScore,
      questionIndex: state.quizState.questionIndex + 1,
      currentQuestion: newQuestion,
      lastAnswer: { isCorrect: true, selectedIndex: answerIndex },
      eliminatedOptions: [],
      revealedRegion: null,
      timerFrozen: false,
    }
  });
}
```

On incorrect (game over), award coins + LP + credits:
```javascript
else {
  const earnedCoins = score * COINS_PER_CORRECT;
  const earnedLP = score * LP_PER_CORRECT;
  const earnedCredits = score * CREDITS_PER_CORRECT;

  set({
    coins: state.coins + earnedCoins,
    geopassCredits: state.geopassCredits + earnedCredits,
    quizState: {
      ...state.quizState,
      isGameOver: true,
      lastAnswer: { isCorrect: false, selectedIndex: answerIndex, correctIndex: currentQuestion.correctIndex },
      earnedCoins,
      earnedLP,
      earnedCredits,
    }
  });
  // Award LP separately (handles level ups)
  get().addLevelPoints(earnedLP);
}
```

- [ ] **Step 11: Update startQuiz to use category and difficulty**

```javascript
startQuiz: () => {
  const state = get();
  const question = generateQuestion(state.quizCategory, state.quizDifficulty);
  set({
    currentView: 'quiz',
    quizState: {
      score: 0,
      questionIndex: 0,
      currentQuestion: question,
      isGameOver: false,
      lastAnswer: null,
      eliminatedOptions: [],
      revealedRegion: null,
      timerFrozen: false,
    }
  });
  return true;
},
```

- [ ] **Step 12: Update generateQuestion to accept category and difficulty**

Modify `generateQuestion` to take `(category, difficulty)` parameters:

```javascript
function generateQuestion(category = 'general', difficulty = 'normal') {
  // Pick category
  const cat = category === 'general'
    ? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]
    : category;

  // Pick country pool based on difficulty
  let pool;
  if (difficulty === 'easy') pool = countriesData.countries.filter(c => EASY_COUNTRIES.includes(c.id));
  else if (difficulty === 'normal') pool = countriesData.countries.filter(c => NORMAL_COUNTRIES.includes(c.id));
  else pool = countriesData.countries; // hard = all

  const targetCountry = pool[Math.floor(Math.random() * pool.length)];

  // Build wrong options based on difficulty
  let wrongPool;
  if (difficulty === 'easy') {
    // Decoys from different regions
    wrongPool = pool.filter(c => c.id !== targetCountry.id && c.region !== targetCountry.region);
  } else if (difficulty === 'hard') {
    // Decoys preferentially from same region or similar characteristics
    const sameRegion = countriesData.countries.filter(c => c.id !== targetCountry.id && c.region === targetCountry.region);
    if (sameRegion.length >= 3) {
      wrongPool = sameRegion;
    } else {
      wrongPool = countriesData.countries.filter(c => c.id !== targetCountry.id);
    }
    // For country_code on hard: prefer codes sharing letters
    if (cat === 'country_code' && targetCountry.alpha2) {
      const letters = targetCountry.alpha2.split('');
      const similar = countriesData.countries.filter(c =>
        c.id !== targetCountry.id && c.alpha2 && letters.some(l => c.alpha2.includes(l))
      );
      if (similar.length >= 3) wrongPool = similar;
    }
  } else {
    wrongPool = pool.filter(c => c.id !== targetCountry.id);
  }

  if (wrongPool.length < 3) wrongPool = countriesData.countries.filter(c => c.id !== targetCountry.id);
  const shuffled = wrongPool.sort(() => Math.random() - 0.5).slice(0, 3);

  const correctAnswer = targetCountry.name;
  const wrongAnswers = shuffled.map(c => c.name);

  const options = [correctAnswer, ...wrongAnswers];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }

  const correctIndex = options.indexOf(correctAnswer);
  const clue = getClue(targetCountry, cat);

  return {
    countryName: targetCountry.name,
    countryFlag: targetCountry.flag,
    category: cat,
    categoryLabel: getCategoryLabel(cat),
    question: getQuestionText(clue, cat),
    options,
    correctIndex,
  };
}
```

- [ ] **Step 13: Update clearData to reset all new state**

```javascript
clearData: () => {
  localStorage.removeItem('geocollect-game');
  set({
    coins: 0,
    inventory: {},
    colorMap: {},
    level: 0,
    levelPoints: 0,
    geopassCredits: 0,
    geopassTier: 0,
    geopassPlusActive: false,
    geopassClaimed: { free: [], plus: [] },
    exchangeTokens: 0,
    wildcards: { fiftyFifty: 0, regionReveal: 0, timeFreeze: 0, skip: 0 },
    quizCategory: 'general',
    quizDifficulty: 'normal',
    currentView: 'dashboard',
    selectedCountry: null,
    quizState: null,
  });
},
```

- [ ] **Step 14: Update persist partialize to include all new fields**

```javascript
partialize: (state) => ({
  coins: state.coins,
  inventory: state.inventory,
  colorMap: state.colorMap,
  level: state.level,
  levelPoints: state.levelPoints,
  geopassCredits: state.geopassCredits,
  geopassTier: state.geopassTier,
  geopassPlusActive: state.geopassPlusActive,
  geopassClaimed: state.geopassClaimed,
  exchangeTokens: state.exchangeTokens,
  wildcards: state.wildcards,
  quizCategory: state.quizCategory,
  quizDifficulty: state.quizDifficulty,
}),
```

- [ ] **Step 15: Update exports**

Keep `export { countriesData }` and `export default useGameStore`. Also export the new constants:

```javascript
export { countriesData, EXCHANGE_EXCLUSIVE_IDS, EXCHANGE_RECIPES, GEOPASS_REWARDS, lpRequiredForLevel };
```

- [ ] **Step 16: Commit**

```bash
git add src/store/gameStore.js
git commit -m "feat: rewrite gameStore with inventory, levels, GeoPass, packs, exchanges, wildcards"
```

---

### Task 3: Update WorldMap — Remove Region, Add Level Bar

**Files:**
- Modify: `src/components/WorldMap.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Update WorldMap state subscriptions**

Replace:
```javascript
const collectedCountries = useGameStore(s => s.collectedCountries);
```
With:
```javascript
const collectedCountries = useGameStore(s => s.getCollectedCountries());
const level = useGameStore(s => s.level);
const levelPoints = useGameStore(s => s.levelPoints);
```

Remove `currentRegionIndex` subscription.

- [ ] **Step 2: Update dashboard stats in WorldMap JSX**

Replace the dashboard-stats div:
```jsx
<div className="dashboard-stats">
    <div className="dash-stat">
        🌍 <strong>{collectedCountries.length}</strong> / {countriesData.countries.length}
    </div>
    <div className="dash-stat level-stat">
        <span>⭐ Lv.{level}</span>
        <div className="level-progress-bar">
            <div className="level-progress-fill" style={{ width: `${(levelPoints / lpRequiredForLevel(level)) * 100}%` }} />
        </div>
        <span className="level-progress-text">{levelPoints} / {lpRequiredForLevel(level)}</span>
    </div>
</div>
```

Import `lpRequiredForLevel` from gameStore.

- [ ] **Step 3: Update all collectedCountries references in WorldMap**

Every place that uses `collectedCountries` in the renderMap callback (creating collectedSet, etc.) now needs to get it from `useGameStore.getState().getCollectedCountries()` instead of `useGameStore.getState().collectedCountries`. Find and replace all instances.

- [ ] **Step 4: Add level bar CSS to index.css**

```css
.level-stat {
  display: flex;
  align-items: center;
  gap: 8px;
}

.level-progress-bar {
  width: 80px;
  height: 6px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
  overflow: hidden;
}

.level-progress-fill {
  height: 100%;
  background: linear-gradient(90deg, #f59e0b, #eab308);
  border-radius: 3px;
  transition: width 0.3s ease;
}

.level-progress-text {
  font-size: 0.7rem;
  color: var(--text-muted);
  min-width: 60px;
}
```

- [ ] **Step 5: Commit**

```bash
git add src/components/WorldMap.jsx src/index.css
git commit -m "feat: replace region display with level progress bar on map"
```

---

### Task 4: Rewrite QuizView — Categories, Difficulty, Timer, Wildcards

**Files:**
- Modify: `src/components/QuizView.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Rewrite QuizView with selection screen, timer, and wildcards**

Full rewrite of QuizView.jsx. Key changes:
- Pre-quiz screen shows category and difficulty selectors (radio buttons / button groups)
- Active quiz has a 10-second countdown bar that depletes, turns yellow at 5s, red at 3s
- Timer auto-triggers game over when it hits 0
- Wildcard buttons shown below options (disabled if count is 0 or already used on this question)
- 50/50 hides 2 options, Region Reveal shows a region hint, Time Freeze stops the timer
- Game over screen shows LP earned + credits earned in addition to coins
- All reward amounts use the constants (5 coins, 60 LP, 30 credits per correct)

The component needs: `useState` for selectedIdx, showResult, and `useEffect` + `useRef` for the timer interval. Timer resets each question. Timer pauses when `timerFrozen` is true in quizState.

Write the complete component (approximately 250 lines).

- [ ] **Step 2: Add timer and wildcard CSS**

```css
.quiz-timer-bar {
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
  margin-bottom: 16px;
}

.quiz-timer-fill {
  height: 100%;
  border-radius: 2px;
  transition: width 0.1s linear;
}

.quiz-timer-fill.green { background: #22c55e; }
.quiz-timer-fill.yellow { background: #eab308; }
.quiz-timer-fill.red { background: #ef4444; }

.quiz-select-screen {
  display: flex;
  flex-direction: column;
  gap: 24px;
  width: 100%;
  max-width: 540px;
}

.quiz-select-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quiz-select-label {
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

.quiz-select-options {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.quiz-select-btn {
  padding: 10px 18px;
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 500;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.quiz-select-btn:hover {
  border-color: var(--accent);
  color: var(--text-primary);
}

.quiz-select-btn.selected {
  background: var(--accent);
  color: white;
  border-color: var(--accent);
}

.wildcard-bar {
  display: flex;
  gap: 8px;
  justify-content: center;
  margin-top: 16px;
}

.wildcard-btn {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 8px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-full);
  background: var(--bg-secondary);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  transition: all var(--transition-fast);
}

.wildcard-btn:hover:not(:disabled) {
  border-color: var(--accent);
  background: rgba(99, 102, 241, 0.1);
  color: var(--text-primary);
}

.wildcard-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

.wildcard-btn .wc-count {
  background: var(--accent);
  color: white;
  border-radius: 50%;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: 700;
}

.quiz-option.eliminated {
  opacity: 0.2;
  pointer-events: none;
}

.quiz-region-hint {
  padding: 8px 16px;
  background: rgba(99, 102, 241, 0.1);
  border: 1px solid rgba(99, 102, 241, 0.3);
  border-radius: var(--radius-md);
  color: var(--accent-light);
  font-size: 0.85rem;
  font-weight: 600;
  text-align: center;
  margin-bottom: 12px;
}

.game-over-rewards {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-bottom: 24px;
  flex-wrap: wrap;
}

.reward-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: var(--radius-full);
  font-weight: 600;
  font-size: 0.85rem;
  border: 1px solid;
}

.reward-badge.coins { background: rgba(251, 191, 36, 0.1); border-color: rgba(251, 191, 36, 0.3); color: var(--coin); }
.reward-badge.lp { background: rgba(168, 85, 247, 0.1); border-color: rgba(168, 85, 247, 0.3); color: #a855f7; }
.reward-badge.credits { background: rgba(59, 130, 246, 0.1); border-color: rgba(59, 130, 246, 0.3); color: #3b82f6; }
```

- [ ] **Step 3: Commit**

```bash
git add src/components/QuizView.jsx src/index.css
git commit -m "feat: add quiz categories, difficulty, 10s timer, and wildcard system"
```

---

### Task 5: Rewrite ShopView — Tabs for Packs, Exchanges, GeoPass

**Files:**
- Modify: `src/components/ShopView.jsx`
- Create: `src/components/PackOpening.jsx`
- Create: `src/components/GeoPassView.jsx`
- Create: `src/components/ExchangeView.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Create PackOpening.jsx**

A simple modal/overlay that shows the result of opening a pack with a reveal animation. Props: `{ result, onClose }`. Shows the reward icon + amount with a brief animation (scale up + fade in). For country drops, shows the flag + name + "NEW!" or "Duplicate".

- [ ] **Step 2: Create ExchangeView.jsx**

Shows the 5 country exchange cards. Each card shows: flag, country name, requirements (X countries, Y coins, Z tokens), and a "Trade" button. Clicking "Trade" opens a country selector modal where the player picks which countries to sacrifice from their inventory. Button disabled if requirements not met.

Import `EXCHANGE_RECIPES` from exchange-recipes.js. Uses `useGameStore` for inventory, coins, exchangeTokens, executeExchange.

- [ ] **Step 3: Create GeoPassView.jsx**

Horizontal scrollable track showing all 100 tiers. Each tier is a small card showing:
- Tier number
- Free reward icon/description
- Plus reward icon/description (dimmed if GeoPass+ not active)
- "Claim" button if tier <= geopassTier and not yet claimed
- Lock icon if tier > geopassTier

Top of the view: GeoPass+ toggle switch, current credits display, "Unlock Next Tier (300)" button.

Import `GEOPASS_REWARDS` from geopass-rewards.js. Uses `useGameStore` for geopassTier, geopassCredits, geopassClaimed, geopassPlusActive, and all claim/unlock actions.

- [ ] **Step 4: Rewrite ShopView.jsx with tabs**

Replace entire ShopView with a tabbed layout:
- Tab bar at top: "Packs" | "Exchanges" | "GeoPass"
- Tab state managed with `useState`
- Packs tab: Shows General Pack card + 20 region pack cards in a grid. Each card shows region name, cost (1000 coins), and "Open" button. Clicking opens a pack and shows PackOpening overlay.
- Exchanges tab: Renders `<ExchangeView />`
- GeoPass tab: Renders `<GeoPassView />`

Also add a "Redeem Tokens" button in the Packs tab footer if player has >= 100 exchange tokens.

- [ ] **Step 5: Add all shop/pack/exchange/geopass CSS**

Add styles for:
- `.shop-tabs` — tab bar at top of shop
- `.shop-tab` — individual tab button (active state)
- `.pack-grid` — grid of pack cards
- `.pack-card` — individual pack card with region name, cost, open button
- `.pack-opening` — the pack reveal overlay/animation
- `.exchange-card` — exchange recipe card
- `.exchange-requirements` — the requirements list
- `.sacrifice-modal` — country picker for sacrifice selection
- `.geopass-track` — horizontal scrollable container
- `.geopass-tier` — individual tier card
- `.geopass-toggle` — the GeoPass+ switch
- `.token-redeem-bar` — footer bar with redeem button

- [ ] **Step 6: Commit**

```bash
git add src/components/ShopView.jsx src/components/PackOpening.jsx src/components/GeoPassView.jsx src/components/ExchangeView.jsx src/index.css
git commit -m "feat: rewrite shop with packs, country exchanges, and GeoPass reward track"
```

---

### Task 6: Create InventoryView

**Files:**
- Create: `src/components/InventoryView.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Create InventoryView.jsx**

Overlay panel (same style as shop — right side, glass background). Shows:
- Header: "Inventory" title, total country count, exchange token balance
- "Redeem 100 Tokens" button (if >= 100 tokens) — opens a country picker grid (all unowned non-exclusive countries)
- Grid of owned countries. Each card shows: flag, name, quantity badge (if > 1), region tag, "Sell" button
- Sell button: if quantity > 1, directly sells. If quantity === 1, shows confirmation warning "This will remove {name} from your map!"
- Uses `useGameStore` for inventory, exchangeTokens, sellCountry, redeemTokens

- [ ] **Step 2: Add inventory CSS**

```css
.inventory-view {
  width: 440px;
  height: calc(100vh - 120px);
  margin-right: 32px;
  background: var(--bg-glass);
  backdrop-filter: blur(24px);
  border: 1px solid var(--border);
  box-shadow: var(--glass-shadow);
  border-radius: var(--radius-xl);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: slideInRight 0.4s cubic-bezier(0.16, 1, 0.3, 1);
}

.inventory-header {
  padding: 24px 32px;
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.inventory-grid {
  flex: 1;
  overflow-y: auto;
  padding: 24px 32px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 10px;
  align-content: start;
}

.inventory-card {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  transition: all var(--transition-fast);
}

.inventory-card-qty {
  background: var(--accent);
  color: white;
  border-radius: 50%;
  width: 22px;
  height: 22px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  flex-shrink: 0;
}

.sell-btn {
  padding: 6px 14px;
  border: 1px solid rgba(239, 68, 68, 0.3);
  border-radius: var(--radius-full);
  background: rgba(239, 68, 68, 0.1);
  color: #ef4444;
  font-family: inherit;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
  transition: all var(--transition-fast);
  white-space: nowrap;
  flex-shrink: 0;
}

.sell-btn:hover {
  background: rgba(239, 68, 68, 0.2);
  border-color: #ef4444;
}
```

- [ ] **Step 3: Commit**

```bash
git add src/components/InventoryView.jsx src/index.css
git commit -m "feat: add inventory view with sell and token redemption"
```

---

### Task 7: Update App.jsx — Navbar, Inventory Route, Currency Displays

**Files:**
- Modify: `src/App.jsx`
- Modify: `src/index.css`

- [ ] **Step 1: Update App.jsx**

- Import `InventoryView`
- Add `exchangeTokens` and `inventory` to useGameStore subscription
- Add inventory button (🎒) to navbar between nav buttons and coin display
- Add exchange token display next to coins: `🔄 {exchangeTokens}`
- Add inventory overlay conditional render (same pattern as shop/quiz)
- Add `'inventory'` as a valid currentView

```jsx
import InventoryView from './components/InventoryView';

// In the component:
const { coins, exchangeTokens, currentView, setView, clearData } = useGameStore();

// In navbar, after navbar-nav div, before coin display:
<button
  className={`nav-btn ${currentView === 'inventory' ? 'active' : ''}`}
  onClick={() => setView('inventory')}
>
  🎒 <span>Inventory</span>
</button>

// In the currency area:
<div className="token-display">
  <span>🔄</span>
  {exchangeTokens}
</div>

// In main, add inventory overlay:
{currentView === 'inventory' && (
  <div className="overlay-wrapper" onClick={() => setView('dashboard')}>
    <InventoryView />
  </div>
)}
```

- [ ] **Step 2: Add token display CSS**

```css
.token-display {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  background: rgba(99, 102, 241, 0.1);
  border: 1px solid rgba(99, 102, 241, 0.2);
  border-radius: var(--radius-full);
  font-weight: 700;
  font-size: 0.9rem;
  color: var(--accent-light);
}
```

- [ ] **Step 3: Commit**

```bash
git add src/App.jsx src/index.css
git commit -m "feat: add inventory nav, exchange token display, and overlay routing"
```

---

### Task 8: Migration — Convert Existing Save Data

**Files:**
- Modify: `src/store/gameStore.js`

- [ ] **Step 1: Add migration in persist config**

Add a `version` and `migrate` function to the persist config so existing players' `collectedCountries` arrays get converted to inventory:

```javascript
{
  name: 'geocollect-game',
  version: 2,
  migrate: (persisted, version) => {
    if (version < 2) {
      // Migrate from collectedCountries array to inventory object
      const old = persisted;
      if (old.collectedCountries && !old.inventory) {
        const inventory = {};
        for (const id of old.collectedCountries) {
          inventory[id] = 1;
        }
        old.inventory = inventory;
        delete old.collectedCountries;
        delete old.currentRegionIndex;
      }
      // Initialize new fields with defaults
      old.level = old.level ?? 0;
      old.levelPoints = old.levelPoints ?? 0;
      old.geopassCredits = old.geopassCredits ?? 0;
      old.geopassTier = old.geopassTier ?? 0;
      old.geopassPlusActive = old.geopassPlusActive ?? false;
      old.geopassClaimed = old.geopassClaimed ?? { free: [], plus: [] };
      old.exchangeTokens = old.exchangeTokens ?? 0;
      old.wildcards = old.wildcards ?? { fiftyFifty: 0, regionReveal: 0, timeFreeze: 0, skip: 0 };
      old.quizCategory = old.quizCategory ?? 'general';
      old.quizDifficulty = old.quizDifficulty ?? 'normal';
    }
    return persisted;
  },
  partialize: (state) => ({ ... }), // same as Task 2 Step 14
}
```

- [ ] **Step 2: Commit**

```bash
git add src/store/gameStore.js
git commit -m "feat: add save data migration from v1 (collectedCountries) to v2 (inventory)"
```

---

### Task 9: Final Integration & Polish

**Files:**
- All modified files

- [ ] **Step 1: Remove the +100 Coins (Dev) button from ShopView**

The old dev button in ShopView header is no longer relevant since the shop is rewritten.

- [ ] **Step 2: Verify all imports are correct**

Check that:
- WorldMap imports `lpRequiredForLevel` from gameStore
- QuizView imports `countriesData` from gameStore
- ShopView imports all needed components and data
- All new components import from correct paths

- [ ] **Step 3: Test the full flow manually**

Open http://localhost:6741 and verify:
- Map shows level bar instead of region name
- Quiz shows category/difficulty selection, timer works, wildcards work
- Shop has three tabs: Packs, Exchanges, GeoPass
- Packs can be opened, results display
- Inventory shows owned countries, sell works
- Exchange tokens display in navbar
- Level ups work, milestones trigger packs/picks
- GeoPass tiers can be unlocked and claimed
- Clear data resets everything

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: complete progression system — levels, GeoPass, packs, inventory, exchanges"
```
