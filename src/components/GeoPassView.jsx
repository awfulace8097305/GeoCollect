import { useRef, useEffect, useState, useMemo } from 'react';
import toast from 'react-hot-toast';
import useGameStore, { GEOPASS_REWARDS, countriesData } from '../store/gameStore';
import PackOpening from './PackOpening';
import CountryPick from './CountryPick';
import { startGeoPassCheckout } from '../store/geopassBilling';
import { getRegionalCountries } from '../utils/mapRegions';

function rewardIcon(reward) {
  if (!reward) return '—';
  switch (reward.type) {
    case 'coins': return '🪙';
    case 'exchangeTokens': return '🔄';
    case 'levelPoints': return '⭐';
    case 'levelUpPoints': return '⬆️';
    case 'geopassCredits': return '🎫';
    case 'geoPoints': return '💠';
    case 'wildcard': return '🃏';
    case 'countryPack': return '📦';
    case 'countryPick': return '🎁';
    case 'specialPick': return '🌟';
    case 'levelUp': return '⬆️';
    default: return '?';
  }
}

function rewardLabel(reward) {
  if (!reward) return '';
  switch (reward.type) {
    case 'coins': return `x${reward.amount}`;
    case 'exchangeTokens': return `x${reward.amount}`;
    case 'levelPoints': return `x${reward.amount}`;
    case 'levelUpPoints': return `x${reward.amount}`;
    case 'geopassCredits': return `x${reward.amount}`;
    case 'geoPoints': return `x${reward.amount}`;
    case 'wildcard': {
      const names = { fiftyFifty: '50/50', regionReveal: 'Region', timeFreeze: 'Freeze', skip: 'Skip' };
      return names[reward.wildcard] || '';
    }
    case 'countryPack': return 'Pack';
    case 'countryPick': return 'Pick 1/3';
    case 'specialPick': return 'Pick!';
    case 'levelUp': return `+${reward.levels} Lv`;
    default: return '';
  }
}

function isRareReward(reward) {
  if (!reward) return false;
  return ['countryPack', 'countryPick', 'specialPick', 'levelUp'].includes(reward.type);
}

function asRevealResult(reward) {
  if (!reward) return null;
  switch (reward.type) {
    case 'coins':
    case 'exchangeTokens':
    case 'geopassCredits':
    case 'geoPoints':
    case 'levelPoints':
    case 'levelUpPoints':
    case 'wildcard':
      return reward;
    case 'levelUp':
      return { type: 'levelUp', levels: reward.levels || 1 };
    default:
      return null;
  }
}

export default function GeoPassView() {
  const {
    geopassCredits, geopassTier, geopassPlusActive, geopassClaimed, inventory,
    claimGeopassReward, getSeasonSpecialPick: getSpecialPick,
  } = useGameStore();

  const { openPack } = useGameStore();
  const mapRegion = useGameStore(s => s.mapRegionOverride || s.mapRegion);

  // Get this season's special pick countries (recalculates when inventory changes)
  const specialPickIds = useMemo(() => getSpecialPick(), [inventory]);
  const specialPickCountries = useMemo(() =>
    specialPickIds.map(id => getRegionalCountries(countriesData.countries, mapRegion).find(c => c.id === id)).filter(Boolean),
    [specialPickIds, mapRegion]
  );
  const [rewardQueue, setRewardQueue] = useState([]);
  const [purchasingGeoPass, setPurchasingGeoPass] = useState(false);
  const roadRef = useRef(null);
  const nextRewardIdRef = useRef(1);

  const activeReward = rewardQueue[0] || null;

  const closeActiveReward = () => {
    setRewardQueue(prev => prev.slice(1));
  };

  const queueRewardUi = (reward, tier) => {
    if (!reward) return;
    const rewardId = nextRewardIdRef.current++;
    if (reward.type === 'countryPack') {
      const result = openPack('general', { free: true });
      if (result) {
        setRewardQueue(prev => [...prev, { id: rewardId, kind: 'pack', result, packName: `GeoPass Pack • Tier ${tier}` }]);
      }
    } else if (reward.type === 'countryPick') {
      setRewardQueue(prev => [...prev, { id: rewardId, kind: 'pick', title: `GeoPass Pick • Tier ${tier}` }]);
    } else if (reward.type === 'specialPick') {
      setRewardQueue(prev => [...prev, { id: rewardId, kind: 'pick', title: `GeoPass Special Pick • Tier ${tier}`, options: reward.options }]);
    } else {
      const result = asRevealResult(reward);
      if (result) {
        setRewardQueue(prev => [...prev, { id: rewardId, kind: 'reveal', result, packName: `GeoPass Reward • Tier ${tier}` }]);
      }
    }
  };

  // Auto-scroll to current progress on mount
  useEffect(() => {
    if (roadRef.current && geopassTier > 0) {
      const node = roadRef.current.querySelector(`[data-tier="${geopassTier}"]`);
      if (node) node.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [geopassTier]);

  // Find the next big plus reward (specialPick at tier 15)
  const specialPickTier = GEOPASS_REWARDS.find(r => r.plus?.type === 'specialPick');

  // Count claimable rewards
  const claimableFree = GEOPASS_REWARDS.filter(
    e => e.tier <= geopassTier && !geopassClaimed.free?.includes(e.tier)
  );
  const claimablePlus = geopassPlusActive
    ? GEOPASS_REWARDS.filter(
        e => e.tier <= geopassTier && e.plus && !geopassClaimed.plus?.includes(e.tier)
      )
    : [];
  const totalClaimable = claimableFree.length + claimablePlus.length;

  const handleClaim = (tier, track) => {
    const reward = claimGeopassReward(tier, track);
    queueRewardUi(reward, tier);
  };

  const handleClaimAll = () => {
    for (const entry of claimableFree) {
      const reward = claimGeopassReward(entry.tier, 'free');
      queueRewardUi(reward, entry.tier);
    }
    for (const entry of claimablePlus) {
      const reward = claimGeopassReward(entry.tier, 'plus');
      queueRewardUi(reward, entry.tier);
    }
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

  return (
    <div className="geopass-container">
      {/* Top section: featured reward + header */}
      <div className="geopass-top">
        {/* Left: Featured reward card */}
        <div className="geopass-featured">
          <div className="geopass-featured-card">
            <div className="geopass-featured-badge">GeoPass+</div>
            <div className="geopass-featured-icon">🌟</div>
            <div className="geopass-featured-title">Special Pick</div>
            <div className="geopass-featured-flags">{specialPickCountries.map(c => c.flag).join(' ')}</div>
            <div className="geopass-featured-desc">
              Choose {specialPickCountries.map(c => c.name).join(', ')}
            </div>
            <div className="geopass-featured-tier">
              Tier {specialPickTier?.tier || 15}
            </div>
          </div>

          {!geopassPlusActive && (
            <button className="geopass-purchase-btn" onClick={handleGeoPassPurchase} disabled={purchasingGeoPass}>
              {purchasingGeoPass ? 'OPENING CHECKOUT…' : 'PURCHASE — $9.99'}
            </button>
          )}
          {geopassPlusActive && (
            <div className="geopass-purchased-badge">✓ GeoPass+ Active</div>
          )}
        </div>

        {/* Right: info + controls */}
        <div className="geopass-info">
          <div className="geopass-info-row">
            <div className="geopass-credits">🎫 {geopassCredits} Credits</div>
            <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
              Tiers unlock every 300 credits
            </div>
          </div>
          <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
            ⏳ Season resets {(() => {
              const now = new Date();
              const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
              const days = Math.ceil((nextMonth - now) / (1000 * 60 * 60 * 24));
              return `in ${days} day${days !== 1 ? 's' : ''}`;
            })()}
          </div>
          {/* Progress bar */}
          <div className="geopass-progress">
            <div className="geopass-progress-bar">
              <div
                className="geopass-progress-fill"
                style={{ width: `${(geopassTier / 100) * 100}%` }}
              />
            </div>
            <span className="geopass-progress-text">{geopassTier} / 100</span>
          </div>
        </div>
      </div>

      {/* Reward Road — two-row horizontal scroll */}
      <div className="geopass-road-wrapper">
        <div className="geopass-road-labels">
          <div className="geopass-row-label plus">GeoPass+</div>
          <div className="geopass-row-label free">Free</div>
        </div>

        <div className="geopass-road" ref={roadRef}>
          {GEOPASS_REWARDS.map((entry) => {
            const isLocked = entry.tier > geopassTier;
            const isUnlocked = entry.tier <= geopassTier;
            const freeClaimed = geopassClaimed.free?.includes(entry.tier);
            const plusClaimed = geopassClaimed.plus?.includes(entry.tier);
            const canClaimFree = isUnlocked && !freeClaimed;
            const canClaimPlus = isUnlocked && !plusClaimed && geopassPlusActive && entry.plus;

            return (
              <div key={entry.tier} className="geopass-column" data-tier={entry.tier}>
                {/* Plus row */}
                <div
                  className={`gp-node plus ${isLocked ? 'locked' : ''} ${plusClaimed ? 'claimed' : ''} ${!geopassPlusActive ? 'inactive' : ''} ${isRareReward(entry.plus) ? 'rare' : ''} ${canClaimPlus ? 'claimable' : ''}`}
                  onClick={() => canClaimPlus && handleClaim(entry.tier, 'plus')}
                >
                  <span className="gp-icon">{entry.plus ? rewardIcon(entry.plus) : '🔒'}</span>
                  <span className="gp-label">{entry.plus ? rewardLabel(entry.plus) : ''}</span>
                  {canClaimPlus && <div className="gp-claim-pip" />}
                </div>

                {/* Tier divider */}
                <div className={`gp-tier-num ${isUnlocked ? 'active' : ''}`}>{entry.tier}</div>

                {/* Free row */}
                <div
                  className={`gp-node free ${isLocked ? 'locked' : ''} ${freeClaimed ? 'claimed' : ''} ${isRareReward(entry.free) ? 'rare' : ''} ${canClaimFree ? 'claimable' : ''}`}
                  onClick={() => canClaimFree && handleClaim(entry.tier, 'free')}
                >
                  <span className="gp-icon">{rewardIcon(entry.free)}</span>
                  <span className="gp-label">{rewardLabel(entry.free)}</span>
                  {canClaimFree && <div className="gp-claim-pip" />}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bottom bar: Claim All */}
      {totalClaimable > 0 && (
        <div className="geopass-bottom-bar">
          <button className="geopass-claim-all-btn" onClick={handleClaimAll}>
            COLLECT ALL ({totalClaimable})
          </button>
        </div>
      )}

      {/* Reward overlay queue */}
      {activeReward?.kind === 'pack' && (
        <PackOpening
          key={activeReward.id}
          result={activeReward.result}
          packName={activeReward.packName}
          onClose={closeActiveReward}
          autoOpen
        />
      )}

      {activeReward?.kind === 'reveal' && (
        <PackOpening
          key={activeReward.id}
          result={activeReward.result}
          packName={activeReward.packName}
          onClose={closeActiveReward}
          autoOpen
        />
      )}

      {activeReward?.kind === 'pick' && (
        <CountryPick
          key={activeReward.id}
          options={activeReward.options}
          title={activeReward.title}
          onClaimed={(result) => {
            const rewardId = nextRewardIdRef.current++;
            setRewardQueue(prev => [...prev, { id: rewardId, kind: 'reveal', result, packName: activeReward.title }]);
          }}
          onClose={closeActiveReward}
        />
      )}
    </div>
  );
}
