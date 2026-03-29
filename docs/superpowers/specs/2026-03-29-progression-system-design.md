# GeoCollect Progression System Design

## Overview

Add leveling, GeoPass, packs, inventory, exchange tokens, wildcards, quiz categories/difficulty/timer, and country exchanges to GeoCollect. The existing map, color system, and core quiz mechanics remain unchanged.

---

## 1. Currencies & Resources

| Resource | Earned from | Used for |
|----------|------------|----------|
| **Coins** | Quiz (5/correct), Level up (50), Packs, GeoPass | Buying packs (1000 each), Country exchanges |
| **Level Points (LP)** | Quiz (60/correct), GeoPass rewards | Leveling up |
| **GeoPass Credits** | Quiz (30/correct) | Unlocking GeoPass reward tiers (300 per tier) |
| **Exchange Tokens** | Selling inventory countries (5 each), GeoPass, Packs | Pick any unowned country (100 tokens), Country exchanges |
| **Wildcards** | GeoPass rewards, Packs (rare) | One-time quiz power-ups |

---

## 2. Level System

### XP Curve
- Level N to N+1 requires: **300 + (N x 100)** LP
  - 0→1: 300 LP
  - 1→2: 400 LP
  - 2→3: 500 LP
  - 10→11: 1300 LP
  - 50→51: 5300 LP

### Level Rewards
- **Every level up**: 50 coins
- **Every 10 levels** (10, 20, 30...): Free country pack — a random country is awarded
- **Every 100 levels** (100, 200...): Country pick — 3 random countries shown, player selects 1

### UI
- Top-left of map replaces the region name line with a level progress bar
- Shows: `Lv.{level}` with a horizontal progress bar and `{currentLP}/{requiredLP}` text
- The country count `X / 194` stat remains above it

---

## 3. GeoPass

A 100-tier reward track. Each tier costs 300 GeoPass Credits to unlock (sequential — must unlock tier 1 before tier 2).

### Free Track Rewards (examples across 100 tiers)
Distributed across all 100 tiers:
- **Coins**: Small (30-50) at ~25 tiers, Medium (100-200) at ~8 tiers, Large (500) at ~3 tiers
- **Exchange Tokens**: Small (3-5) at ~15 tiers, Medium (10-15) at ~5 tiers
- **Level Points**: Small (100-200) at ~10 tiers, Medium (500) at ~5 tiers
- **GeoPass Credits**: (50-100) at ~5 tiers (reinvestable)
- **Wildcards**: Random wildcard at ~8 tiers
- **Country Pack**: At tiers 25, 50, 75, 100
- **Country Pick** (choose 1 of 3): At tier 100

### GeoPass+ Track (unlocked via toggle — free, no real payment)
Same tiers but with additional/better rewards layered on top of the free track:
- Higher coin amounts (2-3x the free track values)
- More exchange tokens
- More wildcards
- **Instant level-ups**: "Gain 1 level" at ~5 tiers, "Gain 3 levels" at tiers 50 and 100
- **Special Pick at tier 15**: Choose from France, UK, or USA
- **Country Pack**: Additional packs at tiers 10, 30, 40, 60, 70, 80, 90
- **Country Pick**: Additional picks at tiers 50

### UI
- Lives in the Shop as a dedicated tab/section called "GeoPass"
- Horizontal scrollable track showing all 100 tiers
- Each tier shows: tier number, free reward icon, GeoPass+ reward icon (locked/unlocked)
- "Claim" button on unlocked-but-unclaimed tiers
- GeoPass+ toggle at the top

---

## 4. Shop Redesign

The shop changes from direct country purchasing to three sections, navigable via tabs:

### Tab 1: Packs
- **General Pack** (1000 coins): Pulls from all countries (except exchange-exclusive 5)
- **Region Packs** (1000 coins each): One per region (20 regions). Pulls from that region's pool only
- Each pack shows the region flag/icon, name, and "Open" button

#### Pack Drop Table

| Drop | Probability | Amount |
|------|------------|--------|
| Coins | 35% | 20-50 |
| Exchange Tokens | 25% | 3-8 |
| GeoPass Credits | 20% | 50-100 |
| Level Points | 10% | 100-200 |
| Wildcard | 7% | 1 random |
| Country | 3% | 1 random from pool |

When a country is pulled: it goes to inventory. If already owned, player sees "Duplicate!" and it's only in inventory (can be sold for 5 exchange tokens). A pack opening animation shows the result.

### Tab 2: Country Exchanges
5 exclusive countries that can only be obtained here:

| Country | Countries Sacrificed | Coins | Exchange Tokens |
|---------|---------------------|-------|-----------------|
| Brazil | 3 | 2,000 | 50 |
| Chad | 2 | 1,500 | 30 |
| UAE | 4 | 3,000 | 60 |
| China | 5 | 4,000 | 80 |
| Japan | 5 | 5,000 | 100 |

- These 5 countries are **excluded** from all packs, GeoPass rewards, level rewards, and exchange token picks
- "Countries Sacrificed" means the player selects N countries from their inventory to consume
- When sacrificed, those countries are removed from inventory and map (if last copy)
- UI shows each exchange as a card with the flag, requirements listed, and a "Trade" button (disabled if requirements not met)

### Tab 3: GeoPass
(Described in section 3 above)

### Exchange Token Redemption
- Accessible from inventory or shop
- 100 exchange tokens → pick any single unowned country (except the 5 exchange-exclusive ones)
- UI: Button "Redeem 100 Tokens" → opens country picker grid

---

## 5. Inventory System

### Access
- New button in the navbar (backpack/bag icon), between the nav buttons and the coin display
- Opens as an overlay panel (similar to current shop panel style)

### Contents
- Grid of all countries the player owns
- Each card shows: flag, name, quantity (if >1), region
- Action buttons per country:
  - **Sell** (5 exchange tokens per copy) — if last copy, warns that it will be removed from map
  - Countries currently on the map show a small map pin indicator

### Inventory as Source of Truth
- A country appears on the map if and only if the player has >= 1 copy in inventory
- Selling the last copy removes it from the map and collection
- The `collectedCountries` derived state is computed from inventory (countries with quantity >= 1)

### State Shape
```
inventory: {
  [countryId]: number  // quantity, 0 or missing = not owned
}
```
The existing `collectedCountries` array becomes a computed getter from inventory keys where quantity > 0.

---

## 6. Quiz Updates

### Category Selection
Before starting a quiz, player selects:
1. **Category**: General (mixed), Capitals, Largest Cities, Country Codes, Flags
2. **Difficulty**: Easy, Normal, Hard

This replaces the current "Ready to start?" screen with a selection UI.

### Difficulty Definitions

**Country pools by difficulty:**
- **Easy**: ~40 well-known countries (USA, UK, France, Germany, Japan, China, India, Brazil, Australia, Canada, Russia, Italy, Spain, Mexico, Egypt, South Korea, Turkey, Saudi Arabia, Argentina, South Africa, Nigeria, Kenya, Thailand, Indonesia, etc.)
- **Normal**: ~100 mid-tier countries (the easy pool + countries like Uruguay, Oman, Croatia, Sri Lanka, Bolivia, Cameroon, etc.)
- **Hard**: All 194 countries

**Option generation by difficulty:**
- **Easy**: Decoy options from different regions than the correct answer. Clearly different names/codes.
- **Normal**: Decoy options from any region. Some plausible similarity allowed.
- **Hard**: Decoy options preferentially from the same region or with similar characteristics. For country codes: decoys that share letters (e.g., CH question → options include China, Chad). For capitals: decoys from same continent. For flags: decoys with similar color schemes.

### Timer
- 10 seconds per question, shown as a countdown bar at the top of the quiz card
- When time runs out → treated as wrong answer → game over
- Visual: bar depletes left-to-right, turns yellow at 5s, red at 3s

### Wildcards (one-time use, consumed from inventory)
Shown as buttons below the quiz options during gameplay:

| Wildcard | Name | Effect |
|----------|------|--------|
| 🎯 | **50/50** | Eliminates 2 wrong options, leaving 1 wrong + 1 correct |
| 🌍 | **Region Reveal** | Shows the region of the correct answer above the options |
| ⏸️ | **Time Freeze** | Pauses the 10s timer for the current question |
| ⏭️ | **Skip** | Skips the question entirely — counts as correct for all rewards (coins, LP, credits) |

- Each wildcard can only be used once per question
- Multiple different wildcards can be used on the same question
- Wildcard buttons show the count the player has remaining
- Wildcards are stored in state: `wildcards: { fiftyFifty: number, regionReveal: number, timeFreeze: number, skip: number }`

---

## 7. State Changes

### New State Shape (gameStore)
```javascript
{
  // Existing (modified)
  coins: number,
  colorMap: {},
  currentView: 'dashboard' | 'quiz' | 'shop' | 'inventory',
  selectedCountry: null | string,
  quizState: null | { ... },

  // Removed
  // collectedCountries: []  — now derived from inventory
  // currentRegionIndex: number  — no longer needed

  // New
  inventory: {},            // { countryId: quantity }
  level: 0,
  levelPoints: 0,           // current LP toward next level
  geopassCredits: 0,
  geopassTier: 0,           // highest unlocked tier (0-100)
  geopassPlusActive: false,  // whether GeoPass+ is toggled on
  geopassClaimed: {          // tracks which tiers have been claimed
    free: [],                // array of tier numbers
    plus: []
  },
  exchangeTokens: 0,
  wildcards: {
    fiftyFifty: 0,
    regionReveal: 0,
    timeFreeze: 0,
    skip: 0
  },

  // Quiz additions
  quizCategory: 'general',   // selected before starting
  quizDifficulty: 'normal',  // selected before starting
}
```

### Derived State
```javascript
collectedCountries: computed → Object.keys(inventory).filter(id => inventory[id] > 0)
```

### New Actions
- `addToInventory(countryId, quantity)`
- `removeFromInventory(countryId, quantity)` — if hits 0, remove from map
- `sellCountry(countryId)` — remove 1 from inventory, gain 5 exchange tokens
- `addLevelPoints(amount)` — add LP, handle level-ups (potentially multiple), award coins
- `openPack(regionOrGeneral)` — deduct 1000 coins, roll drop table, add result
- `executeExchange(exchangeId)` — validate requirements, deduct costs, add country
- `redeemTokens(countryId)` — deduct 100 tokens, add country to inventory
- `unlockGeopassTier()` — deduct 300 credits, increment tier
- `claimGeopassReward(tier, track)` — mark claimed, add reward
- `toggleGeopassPlus()` — toggle GeoPass+ on/off
- `setQuizCategory(category)`
- `setQuizDifficulty(difficulty)`
- `useWildcard(type)` — consume 1 wildcard, apply effect to current question

### Persistence
All new state fields are persisted via the existing zustand `persist` middleware.

---

## 8. Navigation Changes

### Navbar
Current: `[Logo] [Map] [Play] [Shop] [Coins] [Trash]`

New: `[Logo] [Map] [Play] [Shop] [Inventory icon] [Coins] [Exchange Tokens] [Trash]`

- Inventory icon (🎒) opens inventory overlay
- Exchange tokens displayed similar to coins: `🔄 {count}`
- Coins display remains as-is

### Map Dashboard Stats (top-left)
Current:
```
🌍 X / 194
📍 Region Name
```

New:
```
🌍 X / 194
⭐ Lv.{level} [====-----] {currentLP}/{requiredLP}
```

The region name line is replaced with the level progress bar.

---

## 9. Files to Create/Modify

### New Files
- `src/components/InventoryView.jsx` — inventory overlay
- `src/components/PackOpening.jsx` — pack opening animation/result
- `src/components/GeoPassView.jsx` — GeoPass reward track UI
- `src/components/ExchangeView.jsx` — country exchange cards
- `src/data/geopass-rewards.js` — 100-tier reward definitions (free + plus tracks)
- `src/data/quiz-pools.js` — country pools for easy/normal/hard difficulty
- `src/data/exchange-recipes.js` — the 5 exchange requirements

### Modified Files
- `src/store/gameStore.js` — major: new state, actions, derived state, question generation overhaul
- `src/components/App.jsx` — navbar changes, inventory route, new currency displays
- `src/components/ShopView.jsx` — complete rewrite: tabs for Packs/Exchanges/GeoPass
- `src/components/QuizView.jsx` — category/difficulty selection, timer, wildcard buttons
- `src/components/WorldMap.jsx` — dashboard stats: remove region, add level bar
- `src/index.css` — new styles for all new components
