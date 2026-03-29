import { useState } from 'react';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import ExchangeView from './ExchangeView';
import GeoPassView from './GeoPassView';

export default function ShopView() {
  const { coins, exchangeTokens, inventory, openPack, redeemTokens } = useGameStore();
  const [activeTab, setActiveTab] = useState('packs');
  const [packResult, setPackResult] = useState(null);
  const [tokenRedeemOpen, setTokenRedeemOpen] = useState(false);

  const handleOpenPack = (region) => {
    const result = openPack(region);
    if (result) setPackResult(result);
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

  return (
    <div className="shop-view" onClick={(e) => e.stopPropagation()} style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="shop-tabs">
        {['packs', 'exchanges', 'geopass'].map((tab) => (
          <button
            key={tab}
            className={`shop-tab ${activeTab === tab ? 'active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'packs' ? 'Packs' : tab === 'exchanges' ? 'Exchanges' : 'GeoPass'}
          </button>
        ))}
      </div>

      {activeTab === 'packs' && (
        <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
          <div style={{ padding: '16px 32px 0', fontWeight: 600, fontSize: '0.85rem' }}>
            {'\u{1FA99}'} {coins.toLocaleString()} coins
          </div>
          <div className="pack-grid">
            <div className="pack-card">
              <div style={{ fontSize: '1.5rem' }}>{'\u{1F30D}'}</div>
              <div className="pack-card-name">General Pack</div>
              <div className="pack-card-cost">{'\u{1FA99}'} 1,000</div>
              <button
                className="pack-btn"
                disabled={coins < 1000}
                onClick={() => handleOpenPack('general')}
              >
                Open
              </button>
            </div>
            {countriesData.regions.map((region) => (
              <div key={region} className="pack-card">
                <div style={{ fontSize: '1.5rem' }}>{'\u{1F4E6}'}</div>
                <div className="pack-card-name">{region}</div>
                <div className="pack-card-cost">{'\u{1FA99}'} 1,000</div>
                <button
                  className="pack-btn"
                  disabled={coins < 1000}
                  onClick={() => handleOpenPack(region)}
                >
                  Open
                </button>
              </div>
            ))}
          </div>
          {exchangeTokens >= 100 && (
            <div className="token-redeem-bar">
              <button className="token-redeem-btn" onClick={() => setTokenRedeemOpen(true)}>
                Redeem 100 {'\u{1F504}'} {'\u2192'} Pick a Country
              </button>
            </div>
          )}
        </div>
      )}

      {activeTab === 'exchanges' && <ExchangeView />}
      {activeTab === 'geopass' && <GeoPassView />}

      {packResult && (
        <PackOpening result={packResult} onClose={() => setPackResult(null)} />
      )}

      {tokenRedeemOpen && (
        <div className="country-picker-overlay" onClick={() => setTokenRedeemOpen(false)}>
          <div className="country-picker" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0 }}>Pick a Country</h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '8px 0 0' }}>
              Costs 100 {'\u{1F504}'} tokens &mdash; {exchangeTokens} available
            </p>
            <div className="country-picker-grid">
              {unownedNonExclusive.map((country) => (
                <div
                  key={country.id}
                  className="country-picker-item"
                  onClick={() => handleRedeem(country.id)}
                >
                  <div className="country-picker-item-flag">{country.flag}</div>
                  <div className="country-picker-item-name">{country.name}</div>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, textAlign: 'right' }}>
              <button
                className="pack-btn"
                style={{ background: 'var(--bg-card)', color: 'var(--text-secondary)', border: '1px solid var(--border)' }}
                onClick={() => setTokenRedeemOpen(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
