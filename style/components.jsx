/**
 * GeoCollect "Passport Stamp" Design System — Component Reference
 *
 * Every component uses pure Tailwind. Copy class strings directly into your JSX.
 * This file is a REFERENCE — not imported anywhere. Use it as a lookup.
 */

// ============================================================
// 1. NAVIGATION BAR
// ============================================================
export function NavBar() {
  return (
    <nav className="bg-passport-dark h-14 flex items-center px-5 gap-5">
      {/* Logo */}
      <span className="text-teal-500 font-bold text-lg">✈ GeoCollect</span>

      {/* Tabs */}
      <div className="flex gap-4 ml-4">
        <button className="text-teal-400 text-sm font-semibold">Map</button>
        <button className="text-slate-500 text-sm font-semibold">Play</button>
        <button className="text-slate-500 text-sm font-semibold">Shop</button>
        <button className="text-slate-500 text-sm font-semibold">Inventory</button>
      </div>

      {/* Currency pills — right side */}
      <div className="ml-auto flex items-center gap-2">
        <span className="bg-indigo-500/15 text-indigo-400 rounded-[10px] px-3 py-1 text-xs font-bold">🔄 89</span>
        <span className="bg-amber-500/15 text-amber-400 rounded-[10px] px-3 py-1 text-xs font-bold">🪙 1,148</span>
      </div>
    </nav>
  );
}

// ============================================================
// 2. BUTTONS — 3D Push Style
// ============================================================
export function Buttons() {
  return (
    <div className="flex flex-wrap gap-4 p-6">
      {/* Primary (teal) */}
      <button className="bg-teal-600 text-white font-bold text-sm px-6 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Open Pack
      </button>

      {/* Coral / danger */}
      <button className="bg-[#e63946] text-white font-bold text-sm px-6 py-3 rounded-card border-b-4 border-[#c52d3a] active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Sell
      </button>

      {/* Outline */}
      <button className="bg-white text-[#1a1a2e] font-semibold text-sm px-5 py-3 rounded-card border-2 border-[#eee] border-b-4 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Option Text
      </button>

      {/* Sell mini */}
      <button className="bg-[#e63946] text-white text-[11px] font-bold px-3 py-1.5 rounded-[10px] border-b-2 border-[#c52d3a] active:border-b-0 active:translate-y-[2px] transition-all duration-100">
        Sell (5 🔄)
      </button>

      {/* Gold / reward */}
      <button className="bg-amber-500 text-white font-bold text-sm px-6 py-3 rounded-card border-b-4 border-amber-600 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Claim Reward
      </button>

      {/* GeoPass premium */}
      <button className="bg-violet-500 text-white font-bold text-sm px-6 py-3 rounded-card border-b-4 border-violet-600 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Activate GeoPass+
      </button>
    </div>
  );
}

// ============================================================
// 3. CARDS
// ============================================================
export function Cards() {
  return (
    <div className="flex flex-wrap gap-4 p-6">
      {/* Interactive card (pushable) */}
      <div className="bg-white border-2 border-[#eee] border-b-4 rounded-card p-4 cursor-pointer hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all duration-100 w-48 text-center">
        <div className="text-3xl mb-2">📦</div>
        <div className="text-sm font-bold text-[#1a1a2e]">General Pack</div>
        <div className="text-xs font-bold text-amber-500">🪙 1,000</div>
      </div>

      {/* Static card */}
      <div className="bg-white border-2 border-[#eee] rounded-card p-4 w-48">
        <div className="text-sm font-bold text-[#1a1a2e]">Stats</div>
        <div className="text-xs text-slate-500 mt-1">Some info here</div>
      </div>

      {/* Daily free (special border) */}
      <div className="bg-white border-2 border-green-400 border-b-4 rounded-card p-4 cursor-pointer hover:border-green-500 active:border-b-2 active:translate-y-[2px] transition-all duration-100 w-48 text-center">
        <div className="text-3xl mb-2">🎁</div>
        <div className="text-sm font-bold text-[#1a1a2e]">Daily Free</div>
        <div className="text-xs font-bold text-green-500">FREE</div>
      </div>
    </div>
  );
}

// ============================================================
// 4. CHIPS & PILLS
// ============================================================
export function Chips() {
  return (
    <div className="flex flex-wrap items-center gap-3 p-6">
      {/* Category chip — active */}
      <span className="inline-flex items-center bg-teal-600 text-white px-4 py-2 rounded-full text-sm font-semibold cursor-pointer">🌍 General</span>
      {/* Category chip — inactive */}
      <span className="inline-flex items-center border-2 border-[#eee] text-slate-500 px-4 py-2 rounded-full text-sm font-semibold cursor-pointer hover:border-teal-300">🏛 Capitals</span>
      {/* Difficulty — easy */}
      <span className="inline-flex items-center bg-green-500 text-white px-4 py-2 rounded-full text-sm font-semibold">Easy</span>
      {/* Difficulty — hard */}
      <span className="inline-flex items-center bg-[#e63946] text-white px-4 py-2 rounded-full text-sm font-semibold">Hard</span>

      {/* Currency pills */}
      <span className="inline-flex items-center bg-amber-500/15 text-amber-500 rounded-[10px] px-3 py-1 text-xs font-bold">🪙 1,148</span>
      <span className="inline-flex items-center bg-indigo-500/15 text-indigo-400 rounded-[10px] px-3 py-1 text-xs font-bold">🔄 89</span>
      <span className="inline-flex items-center bg-rose-500/15 text-rose-500 rounded-[10px] px-3 py-1 text-xs font-bold">🎫 360</span>

      {/* Owned badge */}
      <span className="inline-flex items-center bg-green-100 text-green-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Owned</span>
      {/* Duplicate badge */}
      <span className="inline-flex items-center bg-teal-100 text-teal-600 text-[10px] font-bold px-2 py-0.5 rounded-full">x2</span>
      {/* GeoPass+ badge */}
      <span className="inline-flex items-center bg-violet-500 text-white text-[10px] font-bold px-3 py-1 rounded-full">GEOPASS+</span>
    </div>
  );
}

// ============================================================
// 5. LABELS & TYPOGRAPHY
// ============================================================
export function Typography() {
  return (
    <div className="p-6 space-y-4">
      <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Section Label</p>
      <p className="text-[10px] uppercase tracking-widest text-teal-600 font-bold">Teal Section Label</p>
      <h1 className="text-2xl font-bold text-[#1a1a2e]">Page Title</h1>
      <h2 className="text-xl font-bold text-[#1a1a2e]">Section Heading</h2>
      <p className="text-sm font-medium text-[#1a1a2e]">Body text — medium weight</p>
      <p className="text-sm text-slate-500">Muted secondary text</p>
      <p className="text-xl font-bold text-[#1a1a2e] leading-snug">What is the capital of Peru?</p>
      <p className="text-xs text-slate-400">Micro caption / hint text</p>
    </div>
  );
}

// ============================================================
// 6. MAP OVERLAY — Collection Counter
// ============================================================
export function MapOverlay() {
  return (
    <div className="bg-[#1a1a2e]/80 backdrop-blur-md rounded-card p-3 inline-block">
      <div className="text-white font-bold text-sm">🌍 133 / 196</div>
      <div className="flex items-center gap-2 mt-1">
        <span className="text-amber-400 text-xs font-bold">⭐ Lv.28</span>
        <div className="h-2 w-24 rounded-full bg-[#1a1a2e] overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-amber-500" />
        </div>
        <span className="text-[10px] text-white/50 font-bold">1578/3100</span>
      </div>
    </div>
  );
}

// ============================================================
// 7. REGION ZOOM CHIPS (Map bottom)
// ============================================================
export function RegionChips() {
  return (
    <div className="flex gap-2 overflow-x-auto px-5 pb-4">
      {['Caribbean', 'Pacific Islands', 'Italy & Microstates', 'Alps & Liechtenstein', 'West Africa Coast'].map(r => (
        <button key={r} className="bg-[#1a1a2e]/80 backdrop-blur-md text-white/70 text-xs font-semibold px-4 py-2 rounded-full whitespace-nowrap hover:text-white transition-colors">
          {r}
        </button>
      ))}
    </div>
  );
}

// ============================================================
// 8. QUIZ — Timer Bar
// ============================================================
export function TimerBar({ percent = 65 }) {
  const color = percent > 40 ? 'bg-teal-500' : percent > 20 ? 'bg-amber-500' : 'bg-[#e63946]';
  return (
    <div className="h-2 rounded-full bg-[#eee] overflow-hidden">
      <div className={`h-full rounded-full transition-all duration-1000 ease-linear ${color}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

// ============================================================
// 9. QUIZ — Option Buttons (4 states)
// ============================================================
export function QuizOptions() {
  return (
    <div className="grid grid-cols-2 gap-3 p-6">
      {/* Default */}
      <button className="bg-white border-2 border-[#eee] border-b-4 rounded-card py-3.5 px-4 text-sm font-semibold text-[#1a1a2e] text-center active:border-b-2 active:translate-y-[2px] transition-all cursor-pointer hover:border-teal-300">
        Lima
      </button>
      {/* Correct */}
      <button className="bg-green-500 border-2 border-green-600 border-b-4 rounded-card py-3.5 px-4 text-sm font-bold text-white text-center">
        ✓ Lima
      </button>
      {/* Wrong */}
      <button className="bg-[#e63946] border-2 border-[#c52d3a] border-b-4 rounded-card py-3.5 px-4 text-sm font-bold text-white text-center">
        ✗ Bogota
      </button>
      {/* Dimmed (unselected after answer) */}
      <button className="bg-white border-2 border-[#eee] border-b-4 rounded-card py-3.5 px-4 text-sm font-semibold text-[#1a1a2e] text-center opacity-50">
        Cusco
      </button>
    </div>
  );
}

// ============================================================
// 10. GAME MODE SELECTION
// ============================================================
export function GameModeSelect() {
  return (
    <div className="bg-white rounded-modal p-8 border-2 border-[#eee] max-w-lg mx-auto text-center">
      <div className="text-4xl mb-3">🎮</div>
      <h2 className="text-xl font-bold text-[#1a1a2e] mb-6">Choose Your Gamemode</h2>
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white rounded-card border-2 border-[#eee] border-b-4 p-6 text-center cursor-pointer hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all">
          <div className="text-4xl mb-2">🧠</div>
          <div className="text-sm font-bold text-[#1a1a2e]">Trivia Quiz</div>
          <div className="text-xs text-slate-400">Answer geography questions</div>
        </div>
        <div className="bg-white rounded-card border-2 border-[#eee] border-b-4 p-6 text-center cursor-pointer hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all">
          <div className="text-4xl mb-2">🗺️</div>
          <div className="text-sm font-bold text-[#1a1a2e]">Map Challenge</div>
          <div className="text-xs text-slate-400">Place countries on a blank map</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 11. CONTINENT SELECTION
// ============================================================
export function ContinentSelect() {
  const continents = [
    { icon: '🌍', name: 'Africa', count: 49 },
    { icon: '🏰', name: 'Europe', count: 37 },
    { icon: '⛩️', name: 'Asia', count: 46 },
    { icon: '🗽', name: 'North America', count: 16 },
    { icon: '🌎', name: 'South America', count: 12 },
    { icon: '🏝️', name: 'Oceania', count: 6 },
  ];
  return (
    <div className="bg-white rounded-modal p-8 border-2 border-[#eee] max-w-lg mx-auto text-center">
      <div className="text-4xl mb-3">🗺️</div>
      <h2 className="text-xl font-bold text-[#1a1a2e] mb-6">Pick a Continent</h2>
      <div className="flex flex-wrap gap-3 justify-center">
        {continents.map(c => (
          <button key={c.name} className="bg-white border-2 border-[#eee] border-b-4 rounded-card px-6 py-4 text-sm font-semibold text-[#1a1a2e] hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all">
            {c.icon} {c.name} <span className="text-slate-400">({c.count})</span>
          </button>
        ))}
      </div>
      <button className="mt-6 bg-white text-[#1a1a2e] font-semibold text-sm px-5 py-3 rounded-card border-2 border-[#eee] border-b-4 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        ← Back
      </button>
    </div>
  );
}

// ============================================================
// 12. DIFFICULTY SELECTION
// ============================================================
export function DifficultySelect() {
  return (
    <div className="bg-white rounded-modal p-8 border-2 border-[#eee] max-w-lg mx-auto text-center">
      <div className="text-4xl mb-3">🎯</div>
      <h2 className="text-xl font-bold text-[#1a1a2e] mb-6">North America Difficulty</h2>
      <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-3">Time Pressure</p>
      <div className="flex flex-wrap gap-3 justify-center mb-6">
        <button className="bg-green-500 text-white px-5 py-2.5 rounded-full text-sm font-bold border-b-3 border-green-600 active:border-b-1 active:translate-y-[1px] transition-all">Easy · 120s</button>
        <button className="border-2 border-[#eee] text-slate-500 px-5 py-2.5 rounded-full text-sm font-semibold hover:border-teal-300">Normal · 96s</button>
        <button className="border-2 border-[#eee] text-slate-500 px-5 py-2.5 rounded-full text-sm font-semibold hover:border-teal-300">Hard · 78s</button>
      </div>
      <p className="text-xs text-slate-400 mb-6">Win reward: 🪙 90 · ⭐ 500 · 🎫 250</p>
      <div className="flex gap-3 justify-center">
        <button className="bg-white text-[#1a1a2e] font-semibold text-sm px-5 py-3 rounded-card border-2 border-[#eee] border-b-4 active:border-b-2 active:translate-y-[2px] transition-all">← Back</button>
        <button className="bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100 flex-1">Start Challenge</button>
      </div>
    </div>
  );
}

// ============================================================
// 13. RESULTS PAGE
// ============================================================
export function ResultsPage() {
  return (
    <div className="bg-white rounded-modal p-8 border-2 border-[#eee] max-w-md mx-auto text-center">
      <div className="text-5xl mb-4">🏆</div>
      <h2 className="text-2xl font-bold text-green-500 mb-2">Challenge Complete!</h2>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4 my-6">
        <div>
          <div className="text-2xl font-extrabold text-[#1a1a2e]">12</div>
          <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Score</div>
        </div>
        <div>
          <div className="text-2xl font-extrabold text-[#1a1a2e]">80%</div>
          <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Accuracy</div>
        </div>
        <div>
          <div className="text-2xl font-extrabold text-[#1a1a2e]">1:14</div>
          <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold">Time</div>
        </div>
      </div>

      {/* Rewards */}
      <div className="bg-paper rounded-card p-4 text-left mb-4">
        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-3">Rewards Earned</p>
        <div className="flex items-center gap-3 py-2 border-b border-[#eee]">
          <span className="text-sm font-bold text-[#1a1a2e]">🪙 +60 Coins</span>
        </div>
        <div className="flex items-center gap-3 py-2 border-b border-[#eee]">
          <span className="text-sm font-bold text-[#1a1a2e]">⭐ +720 Level Points</span>
        </div>
        <div className="flex items-center gap-3 py-2">
          <span className="text-sm font-bold text-[#1a1a2e]">🎫 +360 GeoPass Credits</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-3 mt-6">
        <button className="bg-teal-600 text-white font-bold text-sm px-6 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100 flex-1">Play Again</button>
        <button className="bg-white text-[#1a1a2e] font-semibold text-sm px-5 py-3 rounded-card border-2 border-[#eee] border-b-4 active:border-b-2 active:translate-y-[2px] transition-all duration-100 flex-1">Back to Menu</button>
      </div>
    </div>
  );
}

// ============================================================
// 14. PACK CARD GRID (Shop)
// ============================================================
export function PackGrid() {
  const packs = [
    { icon: '🎁', name: 'Daily Free', price: 'FREE', priceColor: 'text-green-500', border: 'border-green-400' },
    { icon: '🌍', name: 'General', price: '🪙 1,000', priceColor: 'text-amber-500', border: 'border-[#eee]' },
    { icon: '📦', name: 'East Africa', price: '🪙 1,000', priceColor: 'text-amber-500', border: 'border-[#eee]' },
    { icon: '📦', name: 'West Africa', price: '🪙 1,000', priceColor: 'text-amber-500', border: 'border-[#eee]' },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 p-6">
      {packs.map(p => (
        <div key={p.name} className={`bg-white border-2 ${p.border} border-b-4 rounded-card p-4 text-center cursor-pointer hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all duration-100`}>
          <div className="text-3xl mb-2">{p.icon}</div>
          <div className="text-sm font-bold text-[#1a1a2e]">{p.name}</div>
          <div className={`text-xs font-bold ${p.priceColor}`}>{p.price}</div>
        </div>
      ))}
    </div>
  );
}

// ============================================================
// 15. PACK OPENING — Sealed
// ============================================================
export function PackSealed() {
  return (
    <div className="fixed inset-0 bg-[#1a1a2e] flex flex-col items-center justify-center">
      <div className="text-center animate-float cursor-pointer drop-shadow-[0_0_40px_rgba(13,148,136,0.5)]">
        <div className="text-7xl mb-3 drop-shadow-[0_0_24px_rgba(13,148,136,0.6)]">📦</div>
        <div className="text-sm font-bold text-teal-300">General Pack</div>
      </div>
      <p className="text-white/60 text-sm font-semibold animate-pulse mt-6">Tap to open!</p>
    </div>
  );
}

// ============================================================
// 16. PACK OPENING — Reward Reveal
// ============================================================
export function PackReward() {
  return (
    <div className="fixed inset-0 bg-[#1a1a2e] flex flex-col items-center justify-center text-center text-white">
      <p className="text-sm text-white/50 font-semibold mb-4">✨ You got:</p>
      {/* Coins reward */}
      <div className="text-3xl font-extrabold">🪙 22 Coins</div>
      <button className="mt-8 bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Nice!
      </button>
    </div>
  );
}

export function PackRewardCountry() {
  return (
    <div className="fixed inset-0 bg-[#1a1a2e] flex flex-col items-center justify-center text-center text-white">
      <p className="text-sm text-white/50 font-semibold mb-4">✨ You got:</p>
      <div className="text-6xl animate-stamp-in">🇫🇷</div>
      <div className="text-2xl font-bold mt-3">France!</div>
      <div className="text-sm text-white/50">Western Europe</div>
      <button className="mt-8 bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
        Amazing!!
      </button>
    </div>
  );
}

// ============================================================
// 17. INVENTORY ROW
// ============================================================
export function InventoryRow() {
  return (
    <div className="bg-white border-2 border-[#eee] border-b-4 rounded-card p-3 flex items-center gap-3">
      <span className="text-2xl">🇭🇷</span>
      <div className="flex-1">
        <div className="flex items-center gap-1">
          <span className="text-sm font-bold text-[#1a1a2e]">Croatia</span>
          <span className="bg-teal-100 text-teal-600 text-[10px] font-bold px-2 py-0.5 rounded-full">x2</span>
        </div>
        <span className="text-[11px] text-slate-400">Southern Europe</span>
      </div>
      <button className="bg-[#e63946] text-white text-[11px] font-bold px-3 py-1.5 rounded-[10px] border-b-2 border-[#c52d3a] active:border-b-0 active:translate-y-[2px] transition-all duration-100">
        Sell (5 🔄)
      </button>
    </div>
  );
}

// ============================================================
// 18. EXCHANGE ROW
// ============================================================
export function ExchangeRow() {
  return (
    <div className="bg-white border-2 border-[#eee] border-b-4 rounded-card p-4 flex items-center gap-4 cursor-pointer hover:border-teal-300 active:border-b-2 active:translate-y-[2px] transition-all">
      <span className="text-3xl">🇧🇷</span>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-[#1a1a2e]">Brazil</span>
          <span className="bg-green-100 text-green-600 text-[10px] font-bold px-2 py-0.5 rounded-full">Owned</span>
        </div>
        <span className="text-xs text-slate-400">🪙 2,000 · 🔄 50 · 📦 3 countries</span>
      </div>
      <span className="text-teal-500 font-bold ml-auto">→</span>
    </div>
  );
}

// ============================================================
// 19. SHOP TAB BAR
// ============================================================
export function ShopTabs() {
  return (
    <div className="flex gap-1 border-b border-[#eee]">
      <button className="px-4 py-3 text-sm font-semibold text-teal-600 border-b-2 border-teal-600">📦 Packs</button>
      <button className="px-4 py-3 text-sm font-semibold text-slate-400 hover:text-slate-600">🔄 Exchanges</button>
      <button className="px-4 py-3 text-sm font-semibold text-slate-400 hover:text-slate-600">🎫 GeoPass</button>
    </div>
  );
}

// ============================================================
// 20. MODAL / OVERLAY
// ============================================================
export function Modal() {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-modal p-6 max-w-md w-full mx-4 relative">
        <button className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#eee] flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors">✕</button>
        <div className="text-lg font-bold text-[#1a1a2e] mb-4">🌍 General Pack</div>
        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-4">Possible Rewards</p>
        <div className="divide-y divide-[#eee]">
          <div className="flex justify-between py-3"><span className="text-sm">🪙 10–30 Coins</span><span className="text-sm font-bold text-[#e63946]">45%</span></div>
          <div className="flex justify-between py-3"><span className="text-sm">🔄 2–5 Ex. Tokens</span><span className="text-sm font-bold text-indigo-500">25%</span></div>
          <div className="flex justify-between py-3"><span className="text-sm">🎫 30–60 GP Credits</span><span className="text-sm font-bold text-amber-500">18%</span></div>
          <div className="flex justify-between py-3"><span className="text-sm">⭐ 50–110 Lvl Points</span><span className="text-sm font-bold text-amber-500">12%</span></div>
          <div className="flex justify-between py-3"><span className="text-sm">🏳️ 1 Random Country</span><span className="text-sm font-bold text-green-500">3%</span></div>
        </div>
        <button className="w-full mt-4 bg-teal-600 text-white font-bold text-sm py-3.5 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
          Open Pack — 🪙 1,000
        </button>
      </div>
    </div>
  );
}

// ============================================================
// 21. LEVEL UP MODAL
// ============================================================
export function LevelUpModal() {
  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-modal p-8 max-w-sm w-full mx-4 text-center">
        <div className="text-5xl mb-3">⭐</div>
        <h2 className="text-2xl font-bold text-amber-500 mb-1">Level Up!</h2>
        <p className="text-3xl font-extrabold text-[#1a1a2e] mb-4">Level 29</p>
        <p className="text-sm font-bold text-amber-500 mb-2">🪙 +50 coins</p>
        <div className="bg-paper rounded-card p-3 mb-4">
          <p className="text-sm font-bold text-[#1a1a2e]">📦 Country Pack Earned!</p>
        </div>
        <button className="bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
          Continue
        </button>
      </div>
    </div>
  );
}

// ============================================================
// 22. TOAST NOTIFICATIONS
// ============================================================
export function Toasts() {
  return (
    <div className="space-y-3 p-6">
      <div className="bg-green-500 text-white text-sm font-semibold px-4 py-3 rounded-card shadow-lg">✓ Country collected!</div>
      <div className="bg-[#e63946] text-white text-sm font-semibold px-4 py-3 rounded-card shadow-lg">✗ Not enough coins</div>
      <div className="bg-teal-600 text-white text-sm font-semibold px-4 py-3 rounded-card shadow-lg">ℹ Pack opened successfully</div>
    </div>
  );
}

// ============================================================
// 23. MAP QUIZ IN-GAME HEADER
// ============================================================
export function MapQuizHeader() {
  return (
    <div className="flex justify-between items-center px-5 py-3">
      <span className="text-sm font-bold text-green-500">Placed: 3/15</span>
      <div className="flex gap-1">
        <span>❌</span><span>⬜</span><span>⬜</span>
      </div>
      <span className="text-sm font-extrabold text-teal-500">⏱️ 74s</span>
    </div>
  );
}

// ============================================================
// 24. GEOPASS TIER ITEM
// ============================================================
export function GeoPassTierItem() {
  return (
    <div className="flex flex-col items-center gap-1">
      {/* Unlocked */}
      <div className="w-14 h-14 rounded-xl flex items-center justify-center text-lg border-2 border-amber-400 bg-amber-50">🪙</div>
      <span className="text-[10px] text-slate-300 font-bold">T5</span>
    </div>
  );
}

export function GeoPassTierLocked() {
  return (
    <div className="flex flex-col items-center gap-1">
      {/* Locked */}
      <div className="w-14 h-14 rounded-xl flex items-center justify-center text-lg border-2 border-gray-200 bg-gray-100 text-gray-300">🔒</div>
      <span className="text-[10px] text-slate-300 font-bold">T6</span>
    </div>
  );
}
