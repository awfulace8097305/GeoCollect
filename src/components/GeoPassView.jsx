import { useRef, useEffect, useState } from 'react';
import useGameStore, { GEOPASS_REWARDS } from '../store/gameStore';
import PackOpening from './PackOpening';
import CountryPick from './CountryPick';

function rewardIcon(reward) {
  if (!reward) return '—';
  switch (reward.type) {
    case 'coins': return '🪙';
    case 'exchangeTokens': return '🔄';
    case 'levelPoints': return '⭐';
    case 'geopassCredits': return '🎫';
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
    case 'geopassCredits': return `x${reward.amount}`;
    case 'wildcard': {
      const names = { fiftyFifty: '50/50', regionReveal: 'Region', timeFreeze: 'Freeze', skip: 'Skip' };
      return names[reward.wildcard] || '';
    }
    case 'countryPack': return 'Pack';
    case 'countryPick': return 'Pick 1/3';
    case 'specialPick': return '🇫🇷🇬🇧🇺🇸';
    case 'levelUp': return `+${reward.levels} Lv`;
    default: return '';
  }
}

function isRareReward(reward) {
  if (!reward) return false;
  return ['countryPack', 'countryPick', 'specialPick', 'levelUp'].includes(reward.type);
}

export default function GeoPassView() {
  const {
    geopassCredits, geopassTier, geopassPlusActive, geopassClaimed,
    claimGeopassReward, toggleGeopassPlus,
  } = useGameStore();

  const { openPack } = useGameStore();
  const [pendingPack, setPendingPack] = useState(null); // { result, name }
  const [pendingPick, setPendingPick] = useState(null); // { options, title } or { title } for random
  const roadRef = useRef(null);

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
    const tierData = GEOPASS_REWARDS[tier - 1];
    const reward = track === 'free' ? tierData?.free : tierData?.plus;

    // Claim the tier first (marks it as claimed, applies non-pack/pick rewards)
    claimGeopassReward(tier, track);

    // If pack/pick, show the opening UI
    if (reward?.type === 'countryPack') {
      const result = openPack('general');
      if (result) setPendingPack({ result, name: 'GeoPass Pack' });
    } else if (reward?.type === 'countryPick') {
      setPendingPick({ title: 'Country Pick' });
    } else if (reward?.type === 'specialPick') {
      setPendingPick({ options: reward.options, title: 'Special Pick' });
    }
  };

  const handleClaimAll = () => {
    for (const entry of claimableFree) {
      const reward = entry.free;
      claimGeopassReward(entry.tier, 'free');
      // Don't auto-open packs/picks in claim all — just claim the tier
    }
    for (const entry of claimablePlus) {
      claimGeopassReward(entry.tier, 'plus');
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
            <div className="geopass-featured-flags">🇫🇷 🇬🇧 🇺🇸</div>
            <div className="geopass-featured-desc">
              Choose France, UK, or USA
            </div>
            <div className="geopass-featured-tier">
              Tier {specialPickTier?.tier || 15}
            </div>
          </div>

          {!geopassPlusActive && (
            <button className="geopass-purchase-btn" onClick={toggleGeopassPlus}>
              PURCHASE — $9.99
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
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Tiers unlock automatically every 300 credits
            </div>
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

      {/* Pack opening overlay */}
      {pendingPack && (
        <PackOpening
          result={pendingPack.result}
          packName={pendingPack.name}
          onClose={() => setPendingPack(null)}
        />
      )}

      {/* Country pick overlay */}
      {pendingPick && (
        <CountryPick
          options={pendingPick.options}
          title={pendingPick.title}
          onClose={() => setPendingPick(null)}
        />
      )}
    </div>
  );
}
