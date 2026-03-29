import useGameStore, { GEOPASS_REWARDS } from '../store/gameStore';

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
    case 'coins': return `${reward.amount}`;
    case 'exchangeTokens': return `${reward.amount}`;
    case 'levelPoints': return `${reward.amount} LP`;
    case 'geopassCredits': return `${reward.amount}`;
    case 'wildcard': {
      const names = { fiftyFifty: '50/50', regionReveal: 'Region', timeFreeze: 'Freeze', skip: 'Skip' };
      return names[reward.wildcard] || '';
    }
    case 'countryPack': return 'Pack';
    case 'countryPick': return 'Pick';
    case 'specialPick': return 'Special';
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
    unlockGeopassTier, claimGeopassReward, toggleGeopassPlus,
  } = useGameStore();

  return (
    <div className="geopass-container">
      {/* Header */}
      <div className="geopass-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>GeoPass</h2>
          <div className="geopass-credits">🎫 {geopassCredits}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div className="geopass-toggle" onClick={toggleGeopassPlus}>
            <span>GeoPass+</span>
            <div className={`geopass-toggle-switch ${geopassPlusActive ? 'active' : ''}`} />
          </div>
          <button
            className="pack-btn"
            disabled={geopassCredits < 300 || geopassTier >= 100}
            onClick={unlockGeopassTier}
          >
            Unlock Next (300 🎫)
          </button>
        </div>
      </div>

      {/* Reward Road */}
      <div className="geopass-road">
        {GEOPASS_REWARDS.map((entry, i) => {
          const isLocked = entry.tier > geopassTier;
          const isUnlocked = entry.tier <= geopassTier;
          const freeClaimed = geopassClaimed.free?.includes(entry.tier);
          const plusClaimed = geopassClaimed.plus?.includes(entry.tier);
          const canClaimFree = isUnlocked && !freeClaimed;
          const canClaimPlus = isUnlocked && !plusClaimed && geopassPlusActive && entry.plus;

          return (
            <div key={entry.tier} className="geopass-node-group">
              {/* Connector line */}
              {i > 0 && (
                <div className={`geopass-connector ${isUnlocked ? 'filled' : ''}`} />
              )}

              <div className="geopass-node-stack">
                {/* Plus reward (top) */}
                <div
                  className={`geopass-reward-node plus ${isLocked ? 'locked' : ''} ${plusClaimed ? 'claimed' : ''} ${!geopassPlusActive ? 'inactive' : ''} ${isRareReward(entry.plus) ? 'rare' : ''}`}
                  onClick={() => canClaimPlus && claimGeopassReward(entry.tier, 'plus')}
                  style={{ cursor: canClaimPlus ? 'pointer' : 'default' }}
                >
                  <span className="geopass-reward-icon">{entry.plus ? rewardIcon(entry.plus) : '—'}</span>
                  <span className="geopass-reward-label">{entry.plus ? rewardLabel(entry.plus) : ''}</span>
                  {canClaimPlus && <div className="geopass-claim-dot" />}
                </div>

                {/* Tier number */}
                <div className={`geopass-tier-badge ${isUnlocked ? 'unlocked' : ''}`}>
                  {entry.tier}
                </div>

                {/* Free reward (bottom) */}
                <div
                  className={`geopass-reward-node free ${isLocked ? 'locked' : ''} ${freeClaimed ? 'claimed' : ''} ${isRareReward(entry.free) ? 'rare' : ''}`}
                  onClick={() => canClaimFree && claimGeopassReward(entry.tier, 'free')}
                  style={{ cursor: canClaimFree ? 'pointer' : 'default' }}
                >
                  <span className="geopass-reward-icon">{rewardIcon(entry.free)}</span>
                  <span className="geopass-reward-label">{rewardLabel(entry.free)}</span>
                  {canClaimFree && <div className="geopass-claim-dot" />}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
