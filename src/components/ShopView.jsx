import { useState } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import ExchangeView from './ExchangeView';
import GeoPassView from './GeoPassView';

const DROP_TABLE = [
  { type: 'coins', chance: '35%', desc: '20–50 Coins', icon: '🪙' },
  { type: 'tokens', chance: '25%', desc: '3–8 Exchange Tokens', icon: '🔄' },
  { type: 'credits', chance: '20%', desc: '50–100 GeoPass Credits', icon: '🎫' },
  { type: 'lp', chance: '10%', desc: '100–200 Level Points', icon: '⭐' },
  { type: 'wildcard', chance: '7%', desc: '1 Random Wildcard', icon: '🃏' },
  { type: 'country', chance: '3%', desc: '1 Random Country', icon: '🏳️' },
];

export default function ShopView() {
  const { coins, exchangeTokens, inventory, openPack, redeemTokens, geopassPlusActive, toggleGeopassPlus } = useGameStore();
  const [activeTab, setActiveTab] = useState('packs');
  const [packResult, setPackResult] = useState(null); // { result, name }
  const [tokenRedeemOpen, setTokenRedeemOpen] = useState(false);
  const [packDetail, setPackDetail] = useState(null); // region string or null
  const [showCountryPool, setShowCountryPool] = useState(false);

  const handleOpenPack = (region) => {
    const result = openPack(region);
    if (result) {
      const name = region === 'general' ? 'General Pack' : `${region} Pack`;
      setPackResult({ result, name });
      setPackDetail(null);
    }
  };

  const handleRedeem = (countryId) => {
    redeemTokens(countryId);
    setTokenRedeemOpen(false);
  };

  const ownedSet = new Set(
    Object.keys(inventory).filter((id) => inventory[id] > 0)
  );

  const unownedNonExclusive = countriesData.countries.filter(
    (c) => !ownedSet.has(c.id) && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id)
  );

  // Countries in the selected pack's pool
  const packCountryPool = packDetail
    ? (packDetail === 'general'
      ? countriesData.countries.filter(c => !EXCHANGE_EXCLUSIVE_IDS.includes(c.id))
      : countriesData.countries.filter(c => c.region === packDetail && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id)))
    : [];

  return (
    <div className="shop-view">
      <div className="shop-tabs">
        {[
          { id: 'packs', label: '📦 Packs' },
          { id: 'exchanges', label: '🔄 Exchanges' },
          { id: 'geopass', label: '🎫 GeoPass' },
        ].map((tab) => (
          <button
            key={tab.id}
            className={`shop-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'packs' && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          {/* GeoPass+ purchase card */}
          {!geopassPlusActive && (
            <div className="geopass-plus-banner">
              <div className="geopass-plus-banner-left">
                <div className="geopass-plus-banner-icon">🌟</div>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '1rem' }}>GeoPass+</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Unlock premium rewards including France, UK & USA
                  </div>
                </div>
              </div>
              <button className="geopass-purchase-btn" onClick={toggleGeopassPlus}>
                $9.99
              </button>
            </div>
          )}

          <div style={{ padding: '12px 48px 0', fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
            🪙 {coins.toLocaleString()} coins available
          </div>

          <div className="pack-grid">
            {/* General pack */}
            <div className="pack-card" onClick={() => setPackDetail('general')}>
              <div style={{ fontSize: '2rem' }}>🌍</div>
              <div className="pack-card-name">General Pack</div>
              <div className="pack-card-cost">🪙 1,000</div>
            </div>
            {countriesData.regions.map((region) => (
              <div key={region} className="pack-card" onClick={() => setPackDetail(region)}>
                <div style={{ fontSize: '2rem' }}>📦</div>
                <div className="pack-card-name">{region}</div>
                <div className="pack-card-cost">🪙 1,000</div>
              </div>
            ))}
          </div>

          {exchangeTokens >= 100 && (
            <div className="token-redeem-bar">
              <button className="token-redeem-btn" onClick={() => setTokenRedeemOpen(true)}>
                Redeem 100 🔄 → Pick a Country
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'exchanges' && <ExchangeView />}
      {activeTab === 'geopass' && <GeoPassView />}

      {/* Pack Detail Modal */}
      {packDetail && (
        <div className="pack-detail-overlay" onClick={() => { setPackDetail(null); setShowCountryPool(false); }}>
          <div className="pack-detail-modal" onClick={e => e.stopPropagation()}>
            {!showCountryPool ? (
              <>
                <div className="pack-detail-header">
                  <h3 style={{ margin: 0 }}>
                    {packDetail === 'general' ? '🌍 General Pack' : `📦 ${packDetail}`}
                  </h3>
                  <button className="pack-detail-close" onClick={() => setPackDetail(null)}>✕</button>
                </div>

                <div className="pack-detail-subtitle">Possible Rewards</div>

                <div className="pack-detail-drops">
                  {DROP_TABLE.map((drop) => (
                    <div
                      key={drop.type}
                      className={`pack-drop-row ${drop.type === 'country' ? 'clickable' : ''}`}
                      onClick={() => drop.type === 'country' && setShowCountryPool(true)}
                    >
                      <span className="pack-drop-icon">{drop.icon}</span>
                      <span className="pack-drop-desc">{drop.desc}</span>
                      <span className="pack-drop-chance">{drop.chance}</span>
                      {drop.type === 'country' && <span className="pack-drop-arrow">→</span>}
                    </div>
                  ))}
                </div>

                <div className="pack-detail-footer">
                  <div className="pack-detail-cost">🪙 1,000</div>
                  <button
                    className="pack-detail-open-btn"
                    disabled={coins < 1000}
                    onClick={() => handleOpenPack(packDetail)}
                  >
                    Open Pack
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="pack-detail-header">
                  <button className="pack-detail-back" onClick={() => setShowCountryPool(false)}>← Back</button>
                  <h3 style={{ margin: 0 }}>Country Pool ({packCountryPool.length})</h3>
                  <button className="pack-detail-close" onClick={() => { setPackDetail(null); setShowCountryPool(false); }}>✕</button>
                </div>
                <div className="pack-country-pool">
                  {packCountryPool.map(c => (
                    <div key={c.id} className="pack-pool-item">
                      <span style={{ fontSize: '1.3rem' }}>{c.flag}</span>
                      <span className="pack-pool-name">{c.name}</span>
                      {ownedSet.has(c.id) && <span className="pack-pool-owned">Owned</span>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Pack Opening Result */}
      {packResult && (
        <PackOpening result={packResult.result} packName={packResult.name} onClose={() => setPackResult(null)} />
      )}

      {/* Token Redeem Modal */}
      {tokenRedeemOpen && (
        <div className="country-picker-overlay" onClick={() => setTokenRedeemOpen(false)}>
          <div className="country-picker" onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Pick a Country</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '8px 0 0' }}>
              Costs 100 🔄 tokens — {exchangeTokens} available
            </p>
            <div className="country-picker-grid">
              {unownedNonExclusive.map((country) => (
                <div key={country.id} className="country-picker-item" onClick={() => handleRedeem(country.id)}>
                  <div className="country-picker-item-flag">{country.flag}</div>
                  <div className="country-picker-item-name">{country.name}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
