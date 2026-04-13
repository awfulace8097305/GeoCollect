import { useState } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import ExchangeView from './ExchangeView';
import GeoPassView from './GeoPassView';

const DROP_TABLE = [
  { type: 'coins', chance: '45%', desc: '10–30 Coins', icon: '🪙', color: '#e63946' },
  { type: 'tokens', chance: '25%', desc: '2–5 Exchange Tokens', icon: '🔄', color: '#6366f1' },
  { type: 'credits', chance: '18%', desc: '30–60 GeoPass Credits', icon: '🎫', color: '#f59e0b' },
  { type: 'lp', chance: '12%', desc: '50–110 Level Points', icon: '⭐', color: '#f59e0b' },
  { type: 'country', chance: '3%', desc: '1 Random Country', icon: '🏳️', color: '#10b981' },
];

const FREE_DROP_TABLE = [
  { type: 'coins', chance: '50%', desc: '5–15 Coins', icon: '🪙', color: '#e63946' },
  { type: 'tokens', chance: '25%', desc: '1–3 Exchange Tokens', icon: '🔄', color: '#6366f1' },
  { type: 'credits', chance: '15%', desc: '10–30 GeoPass Credits', icon: '🎫', color: '#f59e0b' },
  { type: 'lp', chance: '10%', desc: '20–70 Level Points', icon: '⭐', color: '#f59e0b' },
  { type: 'country', chance: '<1%', desc: '1 Random Country', icon: '🏳️', color: '#10b981' },
];

export default function ShopView() {
  const { coins, exchangeTokens, inventory, openPack, openFreePack, canClaimFreePack, redeemTokens, geopassPlusActive, toggleGeopassPlus } = useGameStore();
  const [activeTab, setActiveTab] = useState('packs');
  const [packResult, setPackResult] = useState(null);
  const [tokenRedeemOpen, setTokenRedeemOpen] = useState(false);
  const [packDetail, setPackDetail] = useState(null);
  const [showCountryPool, setShowCountryPool] = useState(false);
  const [selectedRedeem, setSelectedRedeem] = useState(null);

  const freePackAvailable = canClaimFreePack();

  const handleOpenFreePack = () => {
    const result = openFreePack();
    if (result) {
      setPackResult({ result, name: 'Daily Free Pack' });
      setPackDetail(null);
    }
  };

  const handleOpenPack = (region) => {
    const result = openPack(region);
    if (result) {
      const name = region === 'general' ? 'General Pack' : `${region} Pack`;
      setPackResult({ result, name });
      setPackDetail(null);
    }
  };

  const handleRedeem = () => {
    if (!selectedRedeem || exchangeTokens < 100) return;
    redeemTokens(selectedRedeem);
    setSelectedRedeem(null);
    setTokenRedeemOpen(false);
  };

  const ownedSet = new Set(
    Object.keys(inventory).filter((id) => inventory[id] > 0)
  );

  const unownedNonExclusive = countriesData.countries.filter(
    (c) => !ownedSet.has(c.id) && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id)
  );

  const packCountryPool = packDetail
    ? (packDetail === 'general'
      ? countriesData.countries.filter(c => !EXCHANGE_EXCLUSIVE_IDS.includes(c.id))
      : countriesData.countries.filter(c => c.region === packDetail && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id)))
    : [];

  const tabs = [
    { id: 'packs', label: '📦 Packs' },
    { id: 'exchanges', label: '🔄 Exchanges' },
    { id: 'geopass', label: '🎫 GeoPass' },
  ];

  return (
    <div className="shop-root">
      {/* Tab bar */}
      <div className="shop-tab-bar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`shop-ps-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'packs' && (
        <div className="shop-packs-wrap">
          {/* GeoPass+ banner */}
          {!geopassPlusActive && (
            <div className="shop-geopass-banner">
              <div className="shop-geopass-banner-left">
                <span className="shop-geopass-banner-icon">🌟</span>
                <div>
                  <div className="shop-geopass-banner-title">GeoPass+</div>
                  <div className="shop-geopass-banner-desc">Unlock premium rewards including France, UK & USA</div>
                </div>
              </div>
              <button className="shop-geopass-buy-btn" onClick={toggleGeopassPlus}>$9.99</button>
            </div>
          )}

          {/* Coins available */}
          <div className="shop-coins-bar">
            <span className="shop-coins-pill">🪙 {coins.toLocaleString()}</span>
            <span className="shop-coins-label">coins available</span>
          </div>

          {/* Pack grid */}
          <div className="shop-pack-grid">
            {/* Daily free */}
            <div
              className={`shop-pack-card ${freePackAvailable ? 'free' : 'claimed'}`}
              onClick={() => setPackDetail('free')}
            >
              <div className="shop-pack-icon">🎁</div>
              <div className="shop-pack-name">Daily Free</div>
              <div className={`shop-pack-price ${freePackAvailable ? 'free-price' : 'claimed-price'}`}>
                {freePackAvailable ? 'FREE' : 'Claimed'}
              </div>
            </div>

            {/* General */}
            <div className="shop-pack-card" onClick={() => setPackDetail('general')}>
              <div className="shop-pack-icon">🌍</div>
              <div className="shop-pack-name">General</div>
              <div className="shop-pack-price">🪙 1,000</div>
            </div>

            {/* Region packs */}
            {countriesData.regions.map((region) => (
              <div key={region} className="shop-pack-card" onClick={() => setPackDetail(region)}>
                <div className="shop-pack-icon">📦</div>
                <div className="shop-pack-name">{region}</div>
                <div className="shop-pack-price">🪙 1,000</div>
              </div>
            ))}
          </div>

          {/* Token redeem bar */}
          <div className="shop-token-bar">
            <button className="shop-token-btn" onClick={() => setTokenRedeemOpen(true)}>
              🔄 {exchangeTokens} / 100 — Pick a Country
            </button>
          </div>
        </div>
      )}

      {activeTab === 'exchanges' && <ExchangeView />}
      {activeTab === 'geopass' && <GeoPassView />}

      {/* Pack detail modal */}
      {packDetail && (
        <div className="inv-overlay" onClick={() => { setPackDetail(null); setShowCountryPool(false); }}>
          <div className="shop-detail-modal" onClick={e => e.stopPropagation()}>
            {!showCountryPool ? (
              <>
                <div className="shop-detail-top">
                  <h2 className="shop-detail-title">
                    {packDetail === 'free' ? '🎁 Daily Free Pack' : packDetail === 'general' ? '🌍 General Pack' : `📦 ${packDetail}`}
                  </h2>
                  <button className="shop-detail-close" onClick={() => setPackDetail(null)}>✕</button>
                </div>

                <p className="inv-section-label" style={{ padding: '0 24px', marginTop: 16 }}>Possible Rewards</p>

                <div className="shop-drop-list">
                  {(packDetail === 'free' ? FREE_DROP_TABLE : DROP_TABLE).map((drop) => (
                    <div
                      key={drop.type}
                      className={`shop-drop-row ${drop.type === 'country' && packDetail !== 'free' ? 'clickable' : ''}`}
                      onClick={() => drop.type === 'country' && packDetail !== 'free' && setShowCountryPool(true)}
                    >
                      <span className="shop-drop-icon">{drop.icon}</span>
                      <span className="shop-drop-desc">{drop.desc}</span>
                      <span className="shop-drop-chance" style={{ color: drop.color }}>{drop.chance}</span>
                      {drop.type === 'country' && packDetail !== 'free' && <span className="shop-drop-arrow">→</span>}
                    </div>
                  ))}
                </div>

                <div className="shop-detail-footer">
                  {packDetail === 'free' ? (
                    <button
                      className="shop-open-btn"
                      disabled={!freePackAvailable}
                      onClick={handleOpenFreePack}
                    >
                      {freePackAvailable ? 'Open Free Pack' : 'Already Claimed Today'}
                    </button>
                  ) : (
                    <button
                      className="shop-open-btn"
                      disabled={coins < 1000}
                      onClick={() => handleOpenPack(packDetail)}
                    >
                      Open Pack — 🪙 1,000
                    </button>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="shop-detail-top">
                  <button className="shop-back-btn" onClick={() => setShowCountryPool(false)}>← Back</button>
                  <h2 className="shop-detail-title">Country Pool ({packCountryPool.length})</h2>
                  <button className="shop-detail-close" onClick={() => { setPackDetail(null); setShowCountryPool(false); }}>✕</button>
                </div>
                <div className="shop-country-pool">
                  {packCountryPool.map(c => (
                    <div key={c.id} className="shop-pool-item">
                      <span className="shop-pool-flag">{c.flag}</span>
                      <span className="shop-pool-name">{c.name}</span>
                      {ownedSet.has(c.id) && <span className="inv-qty-badge">Owned</span>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Pack opening */}
      {packResult && (
        <PackOpening result={packResult.result} packName={packResult.name} onClose={() => setPackResult(null)} />
      )}

      {/* Token redeem modal */}
      {tokenRedeemOpen && (
        <div className="inv-overlay" onClick={() => { setTokenRedeemOpen(false); setSelectedRedeem(null); }}>
          <div className="inv-picker" onClick={e => e.stopPropagation()}>
            <div className="inv-picker-header">
              <h2 className="inv-modal-title">Pick a Country</h2>
              <p className="inv-modal-desc">Costs 100 🔄 tokens — {exchangeTokens} available</p>
            </div>
            <div className="inv-picker-grid">
              {unownedNonExclusive.map((country) => (
                <div
                  key={country.id}
                  className={`inv-picker-item ${selectedRedeem === country.id ? 'selected' : ''}`}
                  onClick={() => setSelectedRedeem(country.id)}
                >
                  <div className="inv-picker-flag">{country.flag}</div>
                  <div className="inv-picker-name">{country.name}</div>
                </div>
              ))}
            </div>
            <div style={{ padding: '16px', borderTop: '2px solid #eee' }}>
              <button
                className="shop-open-btn"
                disabled={!selectedRedeem || exchangeTokens < 100}
                onClick={handleRedeem}
              >
                Redeem for 100 🔄
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
