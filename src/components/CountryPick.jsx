import { useState, useMemo, useEffect } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS, SPECIAL_COUNTRY_IDS } from '../store/gameStore';
import { getRegionalCountries } from '../utils/mapRegions';

export default function CountryPick({ options, onClose, onClaimed, title }) {
  const { inventory, addToInventory } = useGameStore();
  const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);
  const [picked, setPicked] = useState(null);
  const [revealed, setRevealed] = useState(false);

  // If specific options provided (specialPick), use those. Otherwise pick 3 random unowned.
  const countries = useMemo(() => {
    if (options) {
      const regionalById = new Map(getRegionalCountries(countriesData.countries, mapRegion).map(c => [c.id, c]));
      return options.map(id => regionalById.get(id)).filter(Boolean);
    }
    const owned = new Set(Object.keys(inventory).filter(id => inventory[id] > 0));
    const pool = getRegionalCountries(countriesData.countries, mapRegion).filter(
      c => !owned.has(c.id) && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id)
    );
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }, [options, inventory, mapRegion]);

  const handlePick = (country) => {
    if (picked) return;
    const result = {
      type: 'country',
      countryId: country.id,
      name: country.name,
      flag: country.flag,
      isDuplicate: (inventory[country.id] || 0) > 0,
    };
    setPicked(country);
    addToInventory(country.id, 1);
    onClaimed?.(result);
  };

  useEffect(() => {
    if (!picked) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 450);
    return () => clearTimeout(timer);
  }, [picked, onClose]);

  if (!revealed) {
    return (
      <div className="pack-opening-overlay">
        <div className="pack-sealed" onClick={() => setRevealed(true)}>
          <div className="pack-sealed-glow" />
          <div className="pack-sealed-icon">🎁</div>
          <div className="pack-sealed-label">{title || 'Country Pick'}</div>
          <div className="pack-sealed-hint">Tap to reveal choices</div>
        </div>
      </div>
    );
  }

  return (
    <div className="pack-opening-overlay">
      <div className="country-pick-modal" onClick={e => e.stopPropagation()}>
        <h3 className="pick-title">{title || 'Choose a Country'}</h3>
        <p className="pick-subtitle">Pick one to add to your collection</p>

        <div className="pick-options">
          {countries.map(country => (
            <div
              key={country.id}
              className={`pick-card ${picked?.id === country.id ? 'selected' : ''} ${picked && picked.id !== country.id ? 'dimmed' : ''}`}
              onClick={() => handlePick(country)}
            >
              <div className="pick-card-flag">{country.flag}</div>
              <div className="pick-card-name">{country.name}</div>
              <div className="pick-card-region">{country.region}</div>
              {picked?.id === country.id && (
                <div className="pick-card-check">✓</div>
              )}
            </div>
          ))}
        </div>

        {picked && (
          <div className="pick-result">
            <div className="pick-result-text">
              {picked.flag} {picked.name} added to your collection!
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
