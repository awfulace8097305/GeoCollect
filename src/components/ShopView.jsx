import { useState } from 'react';
import toast from 'react-hot-toast';
import useGameStore, { countriesData, EXCHANGE_EXCLUSIVE_IDS, SPECIAL_COUNTRY_IDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import ExchangeView from './ExchangeView';
import GeoPassView from './GeoPassView';
import CountryPick from './CountryPick';
import { startGeoPassCheckout } from '../store/geopassBilling';
import { startGeoPointsCheckout } from '../store/geopointsBilling';
import { getRegionalCountries } from '../utils/mapRegions';

const DROP_TABLE = [
  { type: 'coins', chance: '45%', desc: '10–30 Coins', icon: '🪙', color: '#e63946' },
  { type: 'tokens', chance: '25%', desc: '2–5 Exchange Tokens', icon: '🔄', color: '#6366f1' },
  { type: 'credits', chance: '18%', desc: '30–60 GeoPass Credits', icon: '🎫', color: '#f59e0b' },
  { type: 'lup', chance: '7%', desc: '50–80 Level Up Points', icon: '⬆️', color: '#22c55e' },
  { type: 'lp', chance: '5%', desc: '50–110 Level Points', icon: '⭐', color: '#f59e0b' },
  { type: 'country', chance: '3%', desc: '1 Random Country', icon: '🏳️', color: '#10b981' },
];

const FREE_DROP_TABLE = [
  { type: 'coins', chance: '50%', desc: '5–15 Coins', icon: '🪙', color: '#e63946' },
  { type: 'tokens', chance: '25%', desc: '1–3 Exchange Tokens', icon: '🔄', color: '#6366f1' },
  { type: 'credits', chance: '15%', desc: '10–30 GeoPass Credits', icon: '🎫', color: '#f59e0b' },
  { type: 'lup', chance: '5%', desc: '20–30 Level Up Points', icon: '⬆️', color: '#22c55e' },
  { type: 'lp', chance: '5%', desc: '20–70 Level Points', icon: '⭐', color: '#f59e0b' },
  { type: 'country', chance: '<1%', desc: '1 Random Country', icon: '🏳️', color: '#10b981' },
];

const GEOPOINT_OFFERS = [
  { points: 100, price: '$3.99' },
  { points: 200, price: '$6.99' },
  { points: 500, price: '$12.99' },
  { points: 1000, price: '$24.99' },
  { points: 2000, price: '$40.99' },
];

const WILDCARD_OPTIONS = [
  { id: 'fiftyFifty', label: '50/50' },
  { id: 'regionReveal', label: 'Region Reveal' },
  { id: 'timeFreeze', label: 'Time Freeze' },
  { id: 'skip', label: 'Skip' },
];

function getMonthlyLimitKey(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export default function ShopView() {
  const {
    coins,
    geoPoints,
    levelUpPoints,
    exchangeTokens,
    inventory,
    openPack,
    openFreePack,
    canClaimFreePack,
    redeemTokens,
    geopassPlusActive,
    exchangeGeoPointsForCoins,
    openRandomWildcardPack,
    openSelectableWildcardPack,
    openMegaBundle,
    claimFirstGeoPointPack,
    claimShopCountryPick,
    pendingFirstGeoPointPack,
    randomWildcardPacksOpened,
    selectableWildcardPacksOpened,
    selectableWildcardPackUnlocked,
    freeCountryPickAvailable,
    megaBundleLastOpenedMonth,
  } = useGameStore();
  const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);
  const [activeTab, setActiveTab] = useState('packs');
  const [packResult, setPackResult] = useState(null);
  const [tokenRedeemOpen, setTokenRedeemOpen] = useState(false);
  const [packDetail, setPackDetail] = useState(null);
  const [showCountryPool, setShowCountryPool] = useState(false);
  const [selectedRedeem, setSelectedRedeem] = useState(null);
  const [purchasingGeoPass, setPurchasingGeoPass] = useState(false);
  const [purchasingGeoPoints, setPurchasingGeoPoints] = useState(null);
  const [countryPickReward, setCountryPickReward] = useState(null);

  const freePackAvailable = canClaimFreePack();
  const megaBundleUsedThisMonth = megaBundleLastOpenedMonth === getMonthlyLimitKey();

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

  const handleOpenGeoPointPack = (region) => {
    const result = openPack(region, { useGeoPoints: true });
    if (result) {
      const name = region === 'general' ? 'GeoPoint General Pack' : `GeoPoint ${region} Pack`;
      setPackResult({ result, name });
      setPackDetail(null);
    }
  };

  const handleGeoPointOffer = async (offer) => {
    if (purchasingGeoPoints) return;
    setPurchasingGeoPoints(offer.points);
    try {
      await startGeoPointsCheckout(offer.points);
    } catch (error) {
      toast.error(error.message || 'Could not start GeoPoints checkout.');
      setPurchasingGeoPoints(null);
    }
  };

  const handleClaimFirstGeoPointPack = () => {
    const result = claimFirstGeoPointPack();
    if (result) setPackResult({ result, name: 'First GeoPoints Bonus Pack' });
  };

  const handleOpenRandomWildcardPack = () => {
    const result = openRandomWildcardPack();
    if (result) setPackResult({ result, name: 'Wildcard Pack' });
  };

  const handleOpenSelectableWildcardPack = (wildcard) => {
    const result = openSelectableWildcardPack(wildcard);
    if (result) setPackResult({ result, name: 'Choice Wildcard Pack' });
  };

  const handleClaimCountryPick = () => {
    const result = claimShopCountryPick();
    if (result) setCountryPickReward({ title: 'Free Country Pick', options: result.options });
  };

  const handleMegaBundle = () => {
    if (megaBundleUsedThisMonth) {
      toast.error('Mega Bundle is limited to once per month.');
      return;
    }
    const result = openMegaBundle();
    if (!result) {
      toast.error('Not enough GeoPoints for the Mega Bundle.');
      return;
    }
    if (result.type === 'countryPick') {
      setCountryPickReward({ title: 'Mega Bundle Country Pick', options: result.options });
      toast.success('Mega Bundle rewards added. Country Pick unlocked!');
      return;
    }
    setPackResult({ result, name: 'Mega Bundle' });
  };

  const handleRedeem = () => {
    if (!selectedRedeem || exchangeTokens < 100) return;
    redeemTokens(selectedRedeem);
    setSelectedRedeem(null);
    setTokenRedeemOpen(false);
  };

  const handleGeoPassPurchase = async () => {
    if (purchasingGeoPass) return;
    setPurchasingGeoPass(true);
    try {
      const outcome = await startGeoPassCheckout();
      if (outcome?.alreadyActive) {
        toast.success('GeoPass+ is already active on this account.');
        setPurchasingGeoPass(false);
      }
    } catch (error) {
      toast.error(error.message || 'Could not start GeoPass+ checkout.');
      setPurchasingGeoPass(false);
    }
  };

  const ownedSet = new Set(
    Object.keys(inventory).filter((id) => inventory[id] > 0)
  );
  const regionalCountries = getRegionalCountries(countriesData.countries, mapRegion);

  const unownedNonExclusive = regionalCountries.filter(
    (c) => !ownedSet.has(c.id) && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id)
  );

  const packCountryPool = packDetail
    ? (packDetail === 'general'
      ? regionalCountries.filter(c => !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id))
      : regionalCountries.filter(c => c.region === packDetail && !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id)))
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
          <div className="shop-premium-section">
            <div className="shop-section-heading">
              <div>
                <h3>GeoPoints</h3>
                <p>Purchase GeoPoints for premium packs and bundles. First purchase doubles the credited amount and unlocks a bonus country pack.</p>
              </div>
              <span className="shop-geopoints-pill">💠 {geoPoints.toLocaleString()}</span>
            </div>
            <div className="shop-geopoint-offers">
              {GEOPOINT_OFFERS.map((offer) => (
                <button key={offer.points} className="shop-geopoint-offer" onClick={() => handleGeoPointOffer(offer)} disabled={Boolean(purchasingGeoPoints)}>
                  <span>{offer.points.toLocaleString()} 💠</span>
                  <strong>{purchasingGeoPoints === offer.points ? 'Opening…' : offer.price}</strong>
                </button>
              ))}
            </div>
          </div>

          <div className="shop-premium-section">
            <div className="shop-section-heading">
              <div>
                <h3>GeoPoint Packs</h3>
                <p>Premium pack opens and bundles.</p>
              </div>
            </div>
            <div className="shop-pack-grid premium">
              <div className="shop-pack-card premium-pack" onClick={handleOpenRandomWildcardPack}>
                <div className="shop-pack-icon">🃏</div>
                <div className="shop-pack-name">Wildcard Pack</div>
                <div className="shop-pack-price">💠 150 • {Math.min(randomWildcardPacksOpened, 10)}/10</div>
              </div>
              <div className={`shop-pack-card premium-pack ${!selectableWildcardPackUnlocked ? 'locked' : ''}`}>
                <div className="shop-pack-icon">🎯</div>
                <div className="shop-pack-name">Choice Wildcard</div>
                <div className="shop-pack-price">{selectableWildcardPackUnlocked ? `💠 150 • ${Math.min(selectableWildcardPacksOpened, 10)}/10` : 'Unlock after 10'}</div>
                {selectableWildcardPackUnlocked && (
                  <div className="shop-wildcard-mini-grid">
                    {WILDCARD_OPTIONS.map(option => (
                      <button key={option.id} onClick={(e) => { e.stopPropagation(); handleOpenSelectableWildcardPack(option.id); }}>
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className={`shop-pack-card premium-pack mega ${megaBundleUsedThisMonth ? 'locked' : ''}`} onClick={handleMegaBundle}>
                <div className="shop-pack-icon">💎</div>
                <div className="shop-pack-name">Mega Bundle</div>
                <div className="shop-pack-price">{megaBundleUsedThisMonth ? 'Monthly limit reached' : '💠 2,000'}</div>
              </div>
            </div>
          </div>

          {!geopassPlusActive && (
            <div className="shop-geopass-banner">
              <div className="shop-geopass-banner-left">
                <span className="shop-geopass-banner-icon">🌟</span>
                <div>
                  <div className="shop-geopass-banner-title">GeoPass+</div>
                  <div className="shop-geopass-banner-desc">Unlock premium rewards including France, UK & USA</div>
                </div>
              </div>
              <button className="shop-geopass-buy-btn" onClick={handleGeoPassPurchase} disabled={purchasingGeoPass}>
                {purchasingGeoPass ? 'Opening…' : '$9.99'}
              </button>
            </div>
          )}

          {/* Coins available */}
          <div className="shop-coins-bar">
            <span className="shop-coins-pill">🪙 {coins.toLocaleString()}</span>
            <span className="shop-levelup-pill">⬆️ {levelUpPoints.toLocaleString()}</span>
            <button className="shop-inline-convert" disabled={geoPoints < 1} onClick={() => exchangeGeoPointsForCoins(1)}>
              Convert 1 💠 → 5 🪙
            </button>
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
              <div className="shop-pack-price-row">
                <span className="shop-pack-price">🪙 1,000</span>
                <span className="shop-pack-price geopoint-price">💠 200</span>
              </div>
            </div>

            {/* Region packs */}
            {countriesData.regions.filter(region => region !== 'Special').map((region) => (
              <div key={region} className="shop-pack-card" onClick={() => setPackDetail(region)}>
                <div className="shop-pack-icon">📦</div>
                <div className="shop-pack-name">{region}</div>
                <div className="shop-pack-price-row">
                  <span className="shop-pack-price">🪙 1,000</span>
                  <span className="shop-pack-price geopoint-price">💠 200</span>
                </div>
              </div>
            ))}
          </div>

          {/* Token redeem bar */}
          <div className="shop-token-bar">
            {pendingFirstGeoPointPack && (
              <button className="shop-token-btn claim" onClick={handleClaimFirstGeoPointPack}>
                🎁 Claim first GeoPoints country pack
              </button>
            )}
            {freeCountryPickAvailable && (
              <button className="shop-token-btn claim" onClick={handleClaimCountryPick}>
                🎁 Claim free Country Pick
              </button>
            )}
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
                    <div className="shop-open-choice-row">
                      <button
                        className="shop-open-btn"
                        disabled={coins < 1000}
                        onClick={() => handleOpenPack(packDetail)}
                      >
                        Open — 🪙 1,000
                      </button>
                      <button
                        className="shop-open-btn geopoint"
                        disabled={geoPoints < 200}
                        onClick={() => handleOpenGeoPointPack(packDetail)}
                      >
                        Open — 💠 200
                      </button>
                    </div>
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
        <PackOpening result={packResult.result} packName={packResult.name} onClose={() => setPackResult(null)} autoOpen={Boolean(packResult.autoOpen)} />
      )}

      {countryPickReward && (
        <CountryPick
          title={countryPickReward.title}
          options={countryPickReward.options}
          onClaimed={(result) => {
            window.setTimeout(() => {
              setPackResult({ result, name: countryPickReward.title, autoOpen: true });
            }, 460);
          }}
          onClose={() => setCountryPickReward(null)}
        />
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
