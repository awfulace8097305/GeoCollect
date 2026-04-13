import {
  NavBar,
  Buttons,
  Cards,
  Chips,
  Typography,
  MapOverlay,
  RegionChips,
  TimerBar,
  QuizOptions,
  GameModeSelect,
  ContinentSelect,
  DifficultySelect,
  ResultsPage,
  PackGrid,
  PackSealed,
  PackReward,
  PackRewardCountry,
  InventoryRow,
  ExchangeRow,
  ShopTabs,
  Modal,
  LevelUpModal,
  Toasts,
  MapQuizHeader,
  GeoPassTierItem,
  GeoPassTierLocked,
} from '../style/components.jsx';

function Section({ id, title, children, dark }) {
  return (
    <section id={id} className={`mb-12 ${dark ? 'bg-passport-dark rounded-modal p-6' : ''}`}>
      <h2 className={`text-lg font-bold mb-4 ${dark ? 'text-white' : 'text-passport-dark'}`}>
        {title}
      </h2>
      {children}
    </section>
  );
}

const sections = [
  { id: 'nav', title: '1. Navigation Bar' },
  { id: 'buttons', title: '2. Buttons — 3D Push Style' },
  { id: 'cards', title: '3. Cards' },
  { id: 'chips', title: '4. Chips & Pills' },
  { id: 'typography', title: '5. Labels & Typography' },
  { id: 'map-overlay', title: '6. Map Overlay' },
  { id: 'region-chips', title: '7. Region Zoom Chips' },
  { id: 'timer', title: '8. Timer Bar' },
  { id: 'quiz-options', title: '9. Quiz Options (4 states)' },
  { id: 'game-mode', title: '10. Game Mode Selection' },
  { id: 'continent', title: '11. Continent Selection' },
  { id: 'difficulty', title: '12. Difficulty Selection' },
  { id: 'results', title: '13. Results Page' },
  { id: 'packs', title: '14. Pack Card Grid' },
  { id: 'pack-sealed', title: '15. Pack Opening — Sealed' },
  { id: 'pack-reward', title: '16. Pack Reward — Coins' },
  { id: 'pack-reward-country', title: '17. Pack Reward — Country' },
  { id: 'inventory', title: '18. Inventory Row' },
  { id: 'exchange', title: '19. Exchange Row' },
  { id: 'shop-tabs', title: '20. Shop Tab Bar' },
  { id: 'modal', title: '21. Modal / Overlay' },
  { id: 'level-up', title: '22. Level Up Modal' },
  { id: 'toasts', title: '23. Toast Notifications' },
  { id: 'map-quiz-header', title: '24. Map Quiz Header' },
  { id: 'geopass', title: '25. GeoPass Tier Items' },
];

export default function StyleGuide() {
  return (
    <div className="min-h-screen bg-paper">
      {/* Sidebar TOC */}
      <nav className="fixed top-0 left-0 w-56 h-screen overflow-y-auto bg-white border-r-2 border-border p-4 z-50">
        <h1 className="text-sm font-bold text-teal-600 mb-1">GeoCollect</h1>
        <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-4">Passport Stamp Design</p>
        <ul className="space-y-1">
          {sections.map(s => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="text-xs text-slate-500 hover:text-teal-600 font-medium block py-1 transition-colors"
              >
                {s.title}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Main content */}
      <div className="ml-56 p-8 max-w-5xl">
        <header className="mb-10">
          <h1 className="text-2xl font-bold text-passport-dark">Passport Stamp Design System</h1>
          <p className="text-sm text-slate-500 mt-1">All components from the new design, rendered in one place.</p>
        </header>

        <Section id="nav" title="1. Navigation Bar">
          <NavBar />
        </Section>

        <Section id="buttons" title="2. Buttons — 3D Push Style">
          <Buttons />
        </Section>

        <Section id="cards" title="3. Cards">
          <Cards />
        </Section>

        <Section id="chips" title="4. Chips & Pills">
          <Chips />
        </Section>

        <Section id="typography" title="5. Labels & Typography">
          <Typography />
        </Section>

        <Section id="map-overlay" title="6. Map Overlay" dark>
          <MapOverlay />
        </Section>

        <Section id="region-chips" title="7. Region Zoom Chips" dark>
          <RegionChips />
        </Section>

        <Section id="timer" title="8. Timer Bar">
          <div className="max-w-md space-y-3 p-4">
            <p className="text-xs text-slate-400 font-bold">65% — Teal</p>
            <TimerBar percent={65} />
            <p className="text-xs text-slate-400 font-bold">30% — Amber</p>
            <TimerBar percent={30} />
            <p className="text-xs text-slate-400 font-bold">10% — Red</p>
            <TimerBar percent={10} />
          </div>
        </Section>

        <Section id="quiz-options" title="9. Quiz Options (4 states)">
          <QuizOptions />
        </Section>

        <Section id="game-mode" title="10. Game Mode Selection">
          <GameModeSelect />
        </Section>

        <Section id="continent" title="11. Continent Selection">
          <ContinentSelect />
        </Section>

        <Section id="difficulty" title="12. Difficulty Selection">
          <DifficultySelect />
        </Section>

        <Section id="results" title="13. Results Page">
          <ResultsPage />
        </Section>

        <Section id="packs" title="14. Pack Card Grid">
          <PackGrid />
        </Section>

        <Section id="pack-sealed" title="15. Pack Opening — Sealed">
          <div className="relative h-80 rounded-modal overflow-hidden">
            <div className="absolute inset-0 bg-passport-dark flex flex-col items-center justify-center">
              <div className="text-center animate-float cursor-pointer drop-shadow-[0_0_40px_rgba(13,148,136,0.5)]">
                <div className="text-7xl mb-3 drop-shadow-[0_0_24px_rgba(13,148,136,0.6)]">📦</div>
                <div className="text-sm font-bold text-teal-300">General Pack</div>
              </div>
              <p className="text-white/60 text-sm font-semibold animate-pulse mt-6">Tap to open!</p>
            </div>
          </div>
        </Section>

        <Section id="pack-reward" title="16. Pack Reward — Coins">
          <div className="relative h-64 rounded-modal overflow-hidden">
            <div className="absolute inset-0 bg-passport-dark flex flex-col items-center justify-center text-center text-white">
              <p className="text-sm text-white/50 font-semibold mb-4">You got:</p>
              <div className="text-3xl font-extrabold">🪙 22 Coins</div>
              <button className="mt-8 bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
                Nice!
              </button>
            </div>
          </div>
        </Section>

        <Section id="pack-reward-country" title="17. Pack Reward — Country">
          <div className="relative h-72 rounded-modal overflow-hidden">
            <div className="absolute inset-0 bg-passport-dark flex flex-col items-center justify-center text-center text-white">
              <p className="text-sm text-white/50 font-semibold mb-4">You got:</p>
              <div className="text-6xl animate-stamp-in">🇫🇷</div>
              <div className="text-2xl font-bold mt-3">France!</div>
              <div className="text-sm text-white/50">Western Europe</div>
              <button className="mt-8 bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
                Amazing!!
              </button>
            </div>
          </div>
        </Section>

        <Section id="inventory" title="18. Inventory Row">
          <div className="max-w-md space-y-2">
            <InventoryRow />
            <InventoryRow />
          </div>
        </Section>

        <Section id="exchange" title="19. Exchange Row">
          <div className="max-w-md space-y-2">
            <ExchangeRow />
          </div>
        </Section>

        <Section id="shop-tabs" title="20. Shop Tab Bar">
          <ShopTabs />
        </Section>

        <Section id="modal" title="21. Modal / Overlay">
          <div className="relative h-[500px] rounded-modal overflow-hidden">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <div className="bg-white rounded-modal p-6 max-w-md w-full mx-4 relative">
                <button className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#eee] flex items-center justify-center text-slate-500 hover:bg-slate-200 transition-colors">✕</button>
                <div className="text-lg font-bold text-passport-dark mb-4">🌍 General Pack</div>
                <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mb-4">Possible Rewards</p>
                <div className="divide-y divide-border">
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
          </div>
        </Section>

        <Section id="level-up" title="22. Level Up Modal">
          <div className="relative h-96 rounded-modal overflow-hidden">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center">
              <div className="bg-white rounded-modal p-8 max-w-sm w-full mx-4 text-center">
                <div className="text-5xl mb-3">⭐</div>
                <h2 className="text-2xl font-bold text-amber-500 mb-1">Level Up!</h2>
                <p className="text-3xl font-extrabold text-passport-dark mb-4">Level 29</p>
                <p className="text-sm font-bold text-amber-500 mb-2">🪙 +50 coins</p>
                <div className="bg-paper rounded-card p-3 mb-4">
                  <p className="text-sm font-bold text-passport-dark">📦 Country Pack Earned!</p>
                </div>
                <button className="bg-teal-600 text-white font-bold text-sm px-8 py-3 rounded-card border-b-4 border-teal-700 active:border-b-2 active:translate-y-[2px] transition-all duration-100">
                  Continue
                </button>
              </div>
            </div>
          </div>
        </Section>

        <Section id="toasts" title="23. Toast Notifications">
          <Toasts />
        </Section>

        <Section id="map-quiz-header" title="24. Map Quiz Header">
          <div className="bg-white rounded-card border-2 border-border">
            <MapQuizHeader />
          </div>
        </Section>

        <Section id="geopass" title="25. GeoPass Tier Items">
          <div className="flex gap-4 p-4">
            <GeoPassTierItem />
            <GeoPassTierItem />
            <GeoPassTierLocked />
            <GeoPassTierLocked />
          </div>
        </Section>

        <footer className="mt-16 pb-8 text-center text-xs text-slate-400">
          GeoCollect Passport Stamp Design System
        </footer>
      </div>
    </div>
  );
}
