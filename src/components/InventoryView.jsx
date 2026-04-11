import { useState } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS } from '../store/gameStore';

export default function InventoryView() {
  const { inventory, exchangeTokens, sellCountry, redeemTokens } = useGameStore();
  const [confirmSell, setConfirmSell] = useState(null); // countryId to confirm
  const [redeemOpen, setRedeemOpen] = useState(false);

  const ownedCountries = Object.entries(inventory)
    .filter(([_, qty]) => qty > 0)
    .map(([id, qty]) => {
      const country = countriesData.countries.find(c => c.id === id);
      return country ? { ...country, quantity: qty } : null;
    })
    .filter(Boolean)
    .sort((a, b) => a.name.localeCompare(b.name));

  const handleSell = (countryId) => {
    const qty = inventory[countryId] || 0;
    if (qty <= 1) {
      setConfirmSell(countryId);
    } else {
      sellCountry(countryId);
    }
  };

  const confirmSellLast = () => {
    if (confirmSell) {
      sellCountry(confirmSell);
      setConfirmSell(null);
    }
  };

  const handleRedeem = (countryId) => {
    redeemTokens(countryId);
    setRedeemOpen(false);
  };

  // Countries available for token redemption (not owned, not exchange-exclusive)
  const redeemableCountries = countriesData.countries.filter(
    c => !inventory[c.id] && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id)
  );

  return (
    <div className="inventory-view">
      <div className="inventory-header">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--accent-light)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px' }}>
              Inventory
            </div>
            <div style={{ fontSize: '1.3rem', fontWeight: 800 }}>
              {ownedCountries.reduce((sum, c) => sum + c.quantity, 0)} Cards ({ownedCountries.length} Countries)
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--accent-light)' }}>
              🔄 {exchangeTokens} Tokens
            </div>
          </div>
        </div>

        {exchangeTokens >= 100 && (
          <button className="token-redeem-btn" style={{ marginTop: '12px', width: '100%' }} onClick={() => setRedeemOpen(true)}>
            Redeem 100 🔄 → Pick a Country
          </button>
        )}
      </div>

      <div className="inventory-grid">
        {ownedCountries.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '40px 0' }}>
            No countries yet. Open packs in the Shop!
          </div>
        ) : (
          ownedCountries.map(country => (
            <div key={country.id} className="inventory-card">
              <span style={{ fontSize: '1.8rem', flexShrink: 0 }}>{country.flag}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{country.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{country.region}</div>
              </div>
              {country.quantity > 1 && (
                <span className="inventory-card-qty">{country.quantity}</span>
              )}
              <button className="sell-btn" onClick={() => handleSell(country.id)}>
                Sell (5 🔄)
              </button>
            </div>
          ))
        )}
      </div>

      {/* Confirm sell last copy modal */}
      {confirmSell && (
        <div className="sacrifice-overlay" onClick={() => setConfirmSell(null)}>
          <div className="sacrifice-modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '360px', textAlign: 'center' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>⚠️</div>
            <h3 style={{ marginBottom: '8px' }}>Sell Last Copy?</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: '20px' }}>
              This will remove {countriesData.countries.find(c => c.id === confirmSell)?.name} from your map!
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn-danger" onClick={confirmSellLast} style={{ padding: '10px 24px', border: 'none', borderRadius: 'var(--radius-full)', background: '#ef4444', color: 'white', fontFamily: 'inherit', fontSize: '0.85rem', fontWeight: 600, cursor: 'pointer' }}>
                Sell Anyway
              </button>
              <button className="btn-secondary" onClick={() => setConfirmSell(null)}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Token redemption country picker */}
      {redeemOpen && (
        <div className="country-picker-overlay" onClick={() => setRedeemOpen(false)}>
          <div className="country-picker" onClick={e => e.stopPropagation()}>
            <h3 style={{ marginBottom: '4px' }}>Pick a Country</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Spend 100 🔄 to add any country to your collection
            </p>
            <div className="country-picker-grid">
              {redeemableCountries.map(c => (
                <div key={c.id} className="country-picker-item" onClick={() => handleRedeem(c.id)}>
                  <div className="country-picker-item-flag">{c.flag}</div>
                  <div className="country-picker-item-name">{c.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
