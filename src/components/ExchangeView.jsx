import { useState } from 'react';
import useGameStore, { EXCHANGE_RECIPES, EXCHANGE_EXCLUSIVE_IDS, countriesData } from '../store/gameStore';

export default function ExchangeView() {
  const { coins, exchangeTokens, inventory, executeExchange } = useGameStore();
  const [activeRecipe, setActiveRecipe] = useState(null);
  const [selectedSacrifices, setSelectedSacrifices] = useState([]);

  const ownedCountries = Object.keys(inventory).filter(
    (id) => inventory[id] > 0 && !EXCHANGE_EXCLUSIVE_IDS.includes(id)
  );

  const canTrade = (recipe) =>
    coins >= recipe.coinsNeeded &&
    exchangeTokens >= recipe.tokensNeeded &&
    ownedCountries.length >= recipe.countriesNeeded;

  const toggleSacrifice = (id) => {
    setSelectedSacrifices((prev) => {
      if (prev.includes(id)) return prev.filter((s) => s !== id);
      if (activeRecipe && prev.length >= activeRecipe.countriesNeeded) return prev;
      return [...prev, id];
    });
  };

  const handleConfirm = () => {
    if (!activeRecipe) return;
    executeExchange(activeRecipe.id, selectedSacrifices);
    setActiveRecipe(null);
    setSelectedSacrifices([]);
  };

  const handleOpenTrade = (recipe) => {
    setActiveRecipe(recipe);
    setSelectedSacrifices([]);
  };

  return (
    <div className="exchange-grid">
      {EXCHANGE_RECIPES.map((recipe) => (
        <div key={recipe.id} className="exchange-card">
          <div className="exchange-card-flag">{recipe.flag}</div>
          <div className="exchange-card-info">
            <div className="exchange-card-name">{recipe.name}</div>
            <div className="exchange-reqs">
              <span className="exchange-req">{'\u{1FA99}'} {recipe.coinsNeeded.toLocaleString()}</span>
              <span className="exchange-req">{'\u{1F504}'} {recipe.tokensNeeded} tokens</span>
              <span className="exchange-req">{'\u{1F4E6}'} {recipe.countriesNeeded} countries</span>
            </div>
          </div>
          <button
            className="trade-btn"
            disabled={!canTrade(recipe)}
            onClick={() => handleOpenTrade(recipe)}
          >
            Trade
          </button>
        </div>
      ))}

      {activeRecipe && (
        <div className="sacrifice-overlay" onClick={() => setActiveRecipe(null)}>
          <div className="sacrifice-modal" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>
              Select {activeRecipe.countriesNeeded} countries to sacrifice
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '8px 0 0' }}>
              Trading for {activeRecipe.flag} {activeRecipe.name}
            </p>
            <div className="sacrifice-grid">
              {ownedCountries.map((id) => {
                const country = countriesData.countries.find((c) => c.id === id);
                if (!country) return null;
                const isSelected = selectedSacrifices.includes(id);
                return (
                  <div
                    key={id}
                    className={`sacrifice-item ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleSacrifice(id)}
                  >
                    <div className="sacrifice-item-flag">{country.flag}</div>
                    <div className="sacrifice-item-name">{country.name}</div>
                  </div>
                );
              })}
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button
                className="pack-btn"
                style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                onClick={() => setActiveRecipe(null)}
              >
                Cancel
              </button>
              <button
                className="trade-btn"
                disabled={selectedSacrifices.length !== activeRecipe.countriesNeeded}
                onClick={handleConfirm}
              >
                Confirm Trade
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
