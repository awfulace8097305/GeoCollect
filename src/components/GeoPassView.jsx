import useGameStore, { GEOPASS_REWARDS } from '../store/gameStore';

function rewardText(reward) {
  if (!reward) return '';
  switch (reward.type) {
    case 'coins':
      return `\u{1FA99} ${reward.amount}`;
    case 'exchangeTokens':
      return `\u{1F504} ${reward.amount}`;
    case 'levelPoints':
      return `\u2B50 ${reward.amount} LP`;
    case 'geopassCredits':
      return `\u{1F3AB} ${reward.amount}`;
    case 'wildcard': {
      const icons = { fiftyFifty: '\u{1F0CF}', regionReveal: '\u{1F5FA}', timeFreeze: '\u2744\uFE0F', skip: '\u23ED\uFE0F' };
      return icons[reward.wildcard] || '\u{1F0CF}';
    }
    case 'countryPack':
      return '\u{1F4E6} Pack';
    case 'countryPick':
      return '\u{1F381} Pick';
    case 'specialPick':
      return '\u{1F31F} Special';
    case 'levelUp':
      return `\u2B06\uFE0F +${reward.levels} Lv`;
    default:
      return '?';
  }
}

export default function GeoPassView() {
  const {
    geopassCredits,
    geopassTier,
    geopassPlusActive,
    geopassClaimed,
    unlockGeopassTier,
    claimGeopassReward,
    toggleGeopassPlus,
  } = useGameStore();

  const handleClaim = (tier, track) => {
    claimGeopassReward(tier, track);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
      <div className="geopass-header">
        <div className="geopass-toggle" onClick={toggleGeopassPlus}>
          <span>GeoPass+</span>
          <div className={`geopass-toggle-switch ${geopassPlusActive ? 'active' : ''}`} />
        </div>
        <div className="geopass-credits">{'\u{1F3AB}'} {geopassCredits}</div>
        <button
          className="pack-btn"
          disabled={geopassCredits < 300 || geopassTier >= 100}
          onClick={unlockGeopassTier}
        >
          Unlock Next (300)
        </button>
      </div>

      <div className="geopass-track">
        {GEOPASS_REWARDS.map((entry) => {
          const isLocked = entry.tier > geopassTier;
          const isCurrent = entry.tier === geopassTier;
          const freeClaimed = geopassClaimed.free?.includes(entry.tier);
          const plusClaimed = geopassClaimed.plus?.includes(entry.tier);
          const allClaimed = freeClaimed && (plusClaimed || !geopassPlusActive || !entry.plus);

          let tierClass = 'geopass-tier';
          if (isLocked) tierClass += ' locked';
          else if (isCurrent) tierClass += ' current';
          else if (allClaimed) tierClass += ' claimed';

          const canClaimFree = !isLocked && !freeClaimed;
          const canClaimPlus = !isLocked && !plusClaimed && geopassPlusActive && entry.plus;

          return (
            <div key={entry.tier} className={tierClass}>
              <div className="geopass-tier-num">Tier {entry.tier}</div>
              <div className="geopass-reward-line">{rewardText(entry.free)}</div>
              {entry.plus ? (
                <div className={`geopass-reward-line plus ${!geopassPlusActive ? 'inactive' : ''}`}>
                  {rewardText(entry.plus)}
                </div>
              ) : (
                <div className="geopass-reward-line plus inactive">&mdash;</div>
              )}
              {isLocked ? (
                <div style={{ marginTop: 8, fontSize: '1rem', opacity: 0.4 }}>{'\u{1F512}'}</div>
              ) : (
                <>
                  {canClaimFree && (
                    <button className="geopass-claim-btn" onClick={() => handleClaim(entry.tier, 'free')}>
                      Claim Free
                    </button>
                  )}
                  {canClaimPlus && (
                    <button className="geopass-claim-btn" style={{ background: '#f59e0b' }} onClick={() => handleClaim(entry.tier, 'plus')}>
                      Claim+
                    </button>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
