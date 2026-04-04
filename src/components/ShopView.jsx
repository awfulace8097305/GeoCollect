import { useState } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import ExchangeView from './ExchangeView';
import GeoPassView from './GeoPassView';

const DROP_TABLE = [
  { type: 'coins', chance: '45%', desc: '10–30 Coins', icon: '🪙' },
  { type: 'tokens', chance: '25%', desc: '2–5 Exchange Tokens', icon: '🔄' },
  { type: 'credits', chance: '18%', desc: '30–60 GeoPass Credits', icon: '🎫' },
  { type: 'lp', chance: '12%', desc: '50–110 Level Points', icon: '⭐' },
  { type: 'country', chance: '~rare', desc: 'Country (pity system)', icon: '🏳️' },
];

const FREE_DROP_TABLE = [
  { type: 'coins', chance: '50%', desc: '5–15 Coins', icon: '🪙' },
  { type: 'tokens', chance: '25%', desc: '1–3 Exchange Tokens', icon: '🔄' },
  { type: 'credits', chance: '15%', desc: '10–30 GeoPass Credits', icon: '🎫' },
  { type: 'lp', chance: '10%', desc: '20–70 Level Points', icon: '⭐' },
  { type: 'country', chance: '<1%', desc: '1 Random Country', icon: '🏳️' },
];

export default function ShopView() {
  const { coins, exchangeTokens, inventory, openPack, openFreePack, canClaimFreePack, redeemTokens, geopassPlusActive, toggleGeopassPlus } = useGameStore();
  const [activeTab, setActiveTab] = useState('packs');
  const [packResult, setPackResult] = useState(null); // { result, name }
  const [tokenRedeemOpen, setTokenRedeemOpen] = useState(false);
  const [packDetail, setPackDetail] = useState(null); // region string or null
  const [showCountryPool, setShowCountryPool] = useState(false);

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

  const [selectedRedeem, setSelectedRedeem] = useState(null);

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
            {/* Daily free pack */}
            <div
              className={`pack-card ${freePackAvailable ? 'free-pack-available' : 'free-pack-claimed'}`}
              onClick={() => setPackDetail('free')}
            >
              <div style={{ fontSize: '2rem' }}>🎁</div>
              <div className="pack-card-name">Daily Free</div>
              <div className="pack-card-cost">{freePackAvailable ? 'FREE' : 'Claimed'}</div>
            </div>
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

          <div className="token-redeem-bar">
            <button className="token-redeem-btn" onClick={() => setTokenRedeemOpen(true)}>
              🔄 {exchangeTokens} / 100 — Pick a Country
            </button>
          </div>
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
                    {packDetail === 'free' ? '🎁 Daily Free Pack' : packDetail === 'general' ? '🌍 General Pack' : `📦 ${packDetail}`}
                  </h3>
                  <button className="pack-detail-close" onClick={() => setPackDetail(null)}>✕</button>
                </div>

                <div className="pack-detail-subtitle">Possible Rewards</div>

                <div className="pack-detail-drops">
                  {(packDetail === 'free' ? FREE_DROP_TABLE : DROP_TABLE).map((drop) => (
                    <div
                      key={drop.type}
                      className={`pack-drop-row ${drop.type === 'country' ? 'clickable' : ''}`}
                      onClick={() => drop.type === 'country' && packDetail !== 'free' && setShowCountryPool(true)}
                    >
                      <span className="pack-drop-icon">{drop.icon}</span>
                      <span className="pack-drop-desc">{drop.desc}</span>
                      <span className="pack-drop-chance">{drop.chance}</span>
                      {drop.type === 'country' && packDetail !== 'free' && <span className="pack-drop-arrow">→</span>}
                    </div>
                  ))}
                </div>

                <div className="pack-detail-footer">
                  {packDetail === 'free' ? (
                    <button
                      className="pack-detail-open-btn"
                      disabled={!freePackAvailable}
                      onClick={handleOpenFreePack}
                    >
                      {freePackAvailable ? 'Open Free Pack' : 'Already Claimed Today'}
                    </button>
                  ) : (
                    <>
                      <div className="pack-detail-cost">🪙 1,000</div>
                      <button
                        className="pack-detail-open-btn"
                        disabled={coins < 1000}
                        onClick={() => handleOpenPack(packDetail)}
                      >
                        Open Pack
                      </button>
                    </>
                  )}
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
        <div className="country-picker-overlay" onClick={() => { setTokenRedeemOpen(false); setSelectedRedeem(null); }}>
          <div className="country-picker" onClick={e => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Pick a Country</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '8px 0 0' }}>
              Costs 100 🔄 tokens — {exchangeTokens} available
            </p>
            <div className="country-picker-grid">
              {unownedNonExclusive.map((country) => (
                <div
                  key={country.id}
                  className={`country-picker-item ${selectedRedeem === country.id ? 'selected' : ''}`}
                  onClick={() => setSelectedRedeem(country.id)}
                >
                  <div className="country-picker-item-flag">{country.flag}</div>
                  <div className="country-picker-item-name">{country.name}</div>
                </div>
              ))}
            </div>
            <div className="country-picker-footer">
              <button
                className="pack-detail-open-btn"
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
