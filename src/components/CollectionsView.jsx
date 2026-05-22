import { useMemo } from 'react';
import useGameStore, { countriesData, getCountryMasteryLevel } from '../store/gameStore';

const REGION_SETS = [
  { id: 'africa', label: 'Africa Atlas', match: country => country.continent === 'Africa' },
  { id: 'europe', label: 'Europe Atlas', match: country => country.continent === 'Europe' },
  { id: 'asia', label: 'Asia Atlas', match: country => country.continent === 'Asia' },
  { id: 'americas', label: 'Americas Atlas', match: country => ['North America', 'South America'].includes(country.continent) },
  { id: 'oceania', label: 'Oceania Atlas', match: country => country.continent === 'Oceania' },
  { id: 'islands', label: 'Island Nations', match: country => ['Caribbean', 'Pacific Islands', 'Indian Ocean Islands'].includes(country.region) },
  { id: 'microstates', label: 'Tiny States', match: country => country.area <= 1000 },
  { id: 'capitals', label: 'Capital Hunter', match: country => Boolean(country.capital) },
];

function currentSeasonName() {
  const now = new Date();
  return now.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

function daysUntilNextMonth() {
  const now = new Date();
  const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  return Math.max(1, Math.ceil((nextMonth - now) / 86400000));
}

function progressText(done, total) {
  return `${done.toLocaleString()} / ${total.toLocaleString()}`;
}

export default function CollectionsView() {
  const inventory = useGameStore(s => s.inventory || {});
  const countryMastery = useGameStore(s => s.countryMastery || {});
  const levelUpPoints = useGameStore(s => s.levelUpPoints || 0);
  const collectedIds = useMemo(
    () => new Set(Object.keys(inventory).filter(id => inventory[id] > 0)),
    [inventory],
  );

  const collectedCountries = useMemo(
    () => countriesData.countries.filter(country => collectedIds.has(country.id)),
    [collectedIds],
  );

  const levelFiveCount = useMemo(
    () => collectedCountries.filter(country => getCountryMasteryLevel(countryMastery, country.id, inventory) >= 5).length,
    [collectedCountries, countryMastery, inventory],
  );

  const setCards = REGION_SETS.map(set => {
    const pool = countriesData.countries.filter(set.match);
    const done = pool.filter(country => collectedIds.has(country.id)).length;
    return { ...set, done, total: pool.length };
  });

  const seasonGoals = [
    { label: 'Collect 20 countries', done: Math.min(collectedCountries.length, 20), total: 20 },
    { label: 'Reach 10 Level 5 countries', done: Math.min(levelFiveCount, 10), total: 10 },
    { label: 'Complete 3 regional sets', done: Math.min(setCards.filter(card => card.done >= card.total && card.total > 0).length, 3), total: 3 },
  ];

  return (
    <div className="collections-view">
      <section className="collections-hero">
        <div>
          <div className="collections-kicker">Monthly Season</div>
          <h1>{currentSeasonName()} Atlas Run</h1>
          <p>Fresh monthly goals keep the grind going while your country collection stays permanent.</p>
        </div>
        <div className="collections-wallet">
          <div className="collections-wallet-row">
            <span>⬆️</span>
            <strong>{levelUpPoints.toLocaleString()}</strong>
          </div>
          <small>Level Up Points</small>
        </div>
      </section>

      <section className="season-panel">
        <div className="season-panel-header">
          <div>
            <h2>Season Goals</h2>
            <p>Resets in {daysUntilNextMonth()} days</p>
          </div>
        </div>
        <div className="season-goals-grid">
          {seasonGoals.map(goal => (
            <div className="season-goal-card" key={goal.label}>
              <div className="season-goal-title">{goal.label}</div>
              <div className="season-goal-progress">{progressText(goal.done, goal.total)}</div>
              <div className="season-goal-bar"><span style={{ width: `${Math.min(100, (goal.done / goal.total) * 100)}%` }} /></div>
            </div>
          ))}
        </div>
      </section>

      <section className="collections-section">
        <div className="collections-section-header">
          <h2>Collections</h2>
        </div>
        <div className="collection-card-grid">
          {setCards.map(card => (
            <div className="collection-card" key={card.id}>
              <div className="collection-card-title">{card.label}</div>
              <div className="collection-card-count">{progressText(card.done, card.total)}</div>
              <div className="collection-card-bar"><span style={{ width: `${card.total ? (card.done / card.total) * 100 : 0}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
