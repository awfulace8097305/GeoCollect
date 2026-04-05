import { useState } from 'react';
import useGameStore, { EXCHANGE_RECIPES, EXCHANGE_EXCLUSIVE_IDS, countriesData } from '../store/gameStore';

export default function ExchangeView() {
  const { coins, exchangeTokens, inventory, executeExchange } = useGameStore();
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [selectedSacrifices, setSelectedSacrifices] = useState([]);

  // Unique owned country IDs (for checking if user has enough)
  const ownedCountryIds = Object.keys(inventory).filter(
    (id) => inventory[id] > 0 && !EXCHANGE_EXCLUSIVE_IDS.includes(id)
  );

  // Expand duplicates: each copy gets a unique key like "portugal_0", "portugal_1"
  const ownedCountries = [];
  ownedCountryIds.forEach(id => {
    const count = inventory[id];
    for (let i = 0; i < count; i++) {
      ownedCountries.push({ id, key: `${id}_${i}` });
    }
  });

  const toggleSacrifice = (key) => {
    setSelectedSacrifices((prev) => {
      if (prev.includes(key)) return prev.filter((s) => s !== key);
      if (activeRecipe && prev.length >= activeRecipe.countriesNeeded) return prev;
      return [...prev, key];
    });
  };

  // Get actual country IDs from selected keys
  const selectedCountryIds = selectedSacrifices.map(key => key.replace(/_\d+$/, ''));

  const handleQuickAdd = () => {
    if (!activeRecipe) return;
    const needed = activeRecipe.countriesNeeded;
    const available = ownedCountries.filter(c => !selectedSacrifices.includes(c.key));
    const toAdd = available.slice(0, needed - selectedSacrifices.length).map(c => c.key);
    setSelectedSacrifices(prev => [...prev, ...toAdd]);
  };

  const handleConfirm = () => {
    if (!activeRecipe) return;
    const success = executeExchange(activeRecipe.id, selectedCountryIds);
    if (success) {
      setActiveRecipe(null);
      setSelectedSacrifices([]);
    }
  };

  const handleOpenTrade = (recipe) => {
    setActiveRecipe(recipe);
    setSelectedSacrifices([]);
  };

  const alreadyOwned = (recipe) => (inventory[recipe.countryId] || 0) > 0;

  return (
    <div className="exchange-grid">
      {EXCHANGE_RECIPES.map((recipe) => {
        const owned = alreadyOwned(recipe);
        const hasCoins = coins >= recipe.coinsNeeded;
        const hasTokens = exchangeTokens >= recipe.tokensNeeded;
        const hasCountries = ownedCountryIds.length >= recipe.countriesNeeded;

        return (
          <div key={recipe.id} className={`exchange-card ${owned ? 'owned' : ''}`} onClick={() => !owned && handleOpenTrade(recipe)} style={{ cursor: owned ? 'default' : 'pointer' }}>
            <div className="exchange-card-flag">{recipe.flag}</div>
            <div className="exchange-card-info">
              <div className="exchange-card-name">
                {recipe.name}
                {owned && <span className="exchange-owned-badge">Owned</span>}
              </div>
              <div className="exchange-reqs">
                <span className={`exchange-req ${hasCoins ? '' : 'insufficient'}`}>🪙 {recipe.coinsNeeded.toLocaleString()}</span>
                <span className={`exchange-req ${hasTokens ? '' : 'insufficient'}`}>🔄 {recipe.tokensNeeded}</span>
                <span className={`exchange-req ${hasCountries ? '' : 'insufficient'}`}>📦 {recipe.countriesNeeded} countries</span>
              </div>
            </div>
            <div className="exchange-arrow">→</div>
          </div>
        );
      })}

      {activeRecipe && (
        <div className="sacrifice-overlay" onClick={() => setActiveRecipe(null)}>
          <div className="sacrifice-modal" onClick={(e) => e.stopPropagation()}>
            <div className="sacrifice-header">
              <div>
                <h3 style={{ margin: 0 }}>
                  {activeRecipe.flag} {activeRecipe.name}
                </h3>
                <div className="exchange-reqs" style={{ marginTop: '8px' }}>
                  <span className={`exchange-req ${coins >= activeRecipe.coinsNeeded ? '' : 'insufficient'}`}>🪙 {activeRecipe.coinsNeeded.toLocaleString()}</span>
                  <span className={`exchange-req ${exchangeTokens >= activeRecipe.tokensNeeded ? '' : 'insufficient'}`}>🔄 {activeRecipe.tokensNeeded}</span>
                  <span className={`exchange-req ${selectedSacrifices.length >= activeRecipe.countriesNeeded ? '' : 'insufficient'}`}>
                    📦 {selectedSacrifices.length}/{activeRecipe.countriesNeeded} countries
                  </span>
                </div>
              </div>
              <button className="pack-detail-close" onClick={() => setActiveRecipe(null)}>✕</button>
            </div>

            <div style={{ padding: '8px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Select countries to sacrifice</span>
              <button
                className="quick-add-btn"
                onClick={handleQuickAdd}
                disabled={selectedSacrifices.length >= activeRecipe.countriesNeeded || ownedCountries.length === 0}
              >
                Quick Add
              </button>
            </div>

            <div className="sacrifice-grid">
              {ownedCountries.length === 0 ? (
                <div style={{ gridColumn: '1/-1', textAlign: 'center', color: 'var(--text-muted)', padding: '20px' }}>
                  No countries available to sacrifice
                </div>
              ) : (
                ownedCountries.map(({ id, key }) => {
                  const country = countriesData.countries.find((c) => c.id === id);
                  if (!country) return null;
                  const isSelected = selectedSacrifices.includes(key);
                  return (
                    <div
                      key={key}
                      className={`sacrifice-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleSacrifice(key)}
                    >
                      <div className="sacrifice-item-flag">{country.flag}</div>
                      <div className="sacrifice-item-name">{country.name}</div>
                    </div>
                  );
                })
              )}
            </div>

            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', padding: '16px 24px', borderTop: '1px solid var(--border)' }}>
              <button
                className="pack-btn"
                style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                onClick={() => setActiveRecipe(null)}
              >
                Cancel
              </button>
              <button
                className="trade-btn"
                disabled={
                  selectedSacrifices.length !== activeRecipe.countriesNeeded ||
                  coins < activeRecipe.coinsNeeded ||
                  exchangeTokens < activeRecipe.tokensNeeded
                }
                onClick={handleConfirm}
              >
                Confirm Exchange
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
