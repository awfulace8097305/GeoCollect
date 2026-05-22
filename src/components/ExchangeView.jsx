import { useState } from 'react';
import useGameStore, { EXCHANGE_RECIPES, EXCHANGE_EXCLUSIVE_IDS, SPECIAL_COUNTRY_IDS, countriesData } from '../store/gameStore';
import { getRegionalCountry, isCountryAvailableInMap } from '../utils/mapRegions';

export default function ExchangeView() {
  const { coins, geoPoints, exchangeTokens, inventory, executeExchange, exchangeGeoPointsForTokens } = useGameStore();
  const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [selectedSacrifices, setSelectedSacrifices] = useState([]);

  const ownedCountryIds = Object.keys(inventory).filter(
    (id) => inventory[id] > 0
      && !EXCHANGE_EXCLUSIVE_IDS.includes(id)
      && !SPECIAL_COUNTRY_IDS.has(id)
      && isCountryAvailableInMap(id, mapRegion)
  );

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
    <div className="ex-list">
      <div className="ex-row geopoint-exchange" onClick={() => exchangeGeoPointsForTokens(5)}>
        <span className="ex-flag">💠</span>
        <div className="ex-info">
          <div className="ex-name-line">
            <span className="ex-name">GeoPoints to Exchange Token</span>
          </div>
          <div className="ex-reqs">
            <span className={`ex-req ${geoPoints >= 5 ? '' : 'dim'}`}>💠 5</span>
            <span className="ex-req">→</span>
            <span className="ex-req">🔄 1</span>
          </div>
        </div>
        <span className="ex-arrow">→</span>
      </div>

      {EXCHANGE_RECIPES.map((recipe) => {
        const owned = alreadyOwned(recipe);
        const hasCoins = coins >= recipe.coinsNeeded;
        const hasTokens = exchangeTokens >= recipe.tokensNeeded;
        const hasCountries = ownedCountryIds.length >= recipe.countriesNeeded;

        return (
          <div
            key={recipe.id}
            className={`ex-row ${owned ? 'owned' : ''}`}
            onClick={() => !owned && handleOpenTrade(recipe)}
          >
            <span className="ex-flag">{recipe.flag}</span>
            <div className="ex-info">
              <div className="ex-name-line">
                <span className="ex-name">{recipe.name}</span>
                {owned && <span className="inv-qty-badge" style={{ background: '#dcfce7', color: '#16a34a' }}>Owned</span>}
              </div>
              <div className="ex-reqs">
                <span className={`ex-req ${hasCoins ? '' : 'dim'}`}>🪙 {recipe.coinsNeeded.toLocaleString()}</span>
                <span className={`ex-req ${hasTokens ? '' : 'dim'}`}>🔄 {recipe.tokensNeeded}</span>
                <span className={`ex-req ${hasCountries ? '' : 'dim'}`}>📦 {recipe.countriesNeeded}</span>
              </div>
            </div>
            {!owned && <span className="ex-arrow">→</span>}
          </div>
        );
      })}

      {/* Trade modal */}
      {activeRecipe && (
        <div className="inv-overlay" onClick={() => setActiveRecipe(null)}>
          <div className="ex-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ex-modal-top">
              <div>
                <h2 className="ex-modal-title">{activeRecipe.flag} {activeRecipe.name}</h2>
                <div className="ex-reqs" style={{ marginTop: 6 }}>
                  <span className={`ex-req ${coins >= activeRecipe.coinsNeeded ? '' : 'dim'}`}>🪙 {activeRecipe.coinsNeeded.toLocaleString()}</span>
                  <span className={`ex-req ${exchangeTokens >= activeRecipe.tokensNeeded ? '' : 'dim'}`}>🔄 {activeRecipe.tokensNeeded}</span>
                  <span className={`ex-req ${selectedSacrifices.length >= activeRecipe.countriesNeeded ? '' : 'dim'}`}>
                    📦 {selectedSacrifices.length}/{activeRecipe.countriesNeeded}
                  </span>
                </div>
              </div>
              <button className="shop-detail-close" onClick={() => setActiveRecipe(null)}>✕</button>
            </div>

            <div className="ex-sacrifice-bar">
              <span className="ex-sacrifice-label">Select countries to sacrifice</span>
              <button
                className="ex-quick-btn"
                onClick={handleQuickAdd}
                disabled={selectedSacrifices.length >= activeRecipe.countriesNeeded || ownedCountries.length === 0}
              >
                Quick Add
              </button>
            </div>

            <div className="ex-sacrifice-grid">
              {ownedCountries.length === 0 ? (
                <div className="ex-sacrifice-empty">No countries available to sacrifice</div>
              ) : (
                ownedCountries.map(({ id, key }) => {
                  const baseCountry = countriesData.countries.find((c) => c.id === id);
                  if (!baseCountry) return null;
                  const country = getRegionalCountry(baseCountry, mapRegion);
                  const isSelected = selectedSacrifices.includes(key);
                  return (
                    <div
                      key={key}
                      className={`ex-sacrifice-item ${isSelected ? 'selected' : ''}`}
                      onClick={() => toggleSacrifice(key)}
                    >
                      <div className="ex-sacrifice-flag">{country.flag}</div>
                      <div className="ex-sacrifice-name">{country.name}</div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="ex-modal-footer">
              <button className="inv-outline-btn" onClick={() => setActiveRecipe(null)}>Cancel</button>
              <button
                className="shop-open-btn"
                style={{ flex: 1 }}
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
