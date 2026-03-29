export default function PackOpening({ result, onClose }) {
  const WILDCARD_NAMES = {
    fiftyFifty: '50/50',
    regionReveal: 'Region Reveal',
    timeFreeze: 'Time Freeze',
    skip: 'Skip',
  };

  let icon = '';
  let text = '';
  let detail = '';

  switch (result.type) {
    case 'coins':
      icon = '\u{1FA99}';
      text = `${result.amount} Coins`;
      detail = 'Added to your balance';
      break;
    case 'exchangeTokens':
      icon = '\u{1F504}';
      text = `${result.amount} Exchange Tokens`;
      detail = 'Use these in the Exchange shop';
      break;
    case 'geopassCredits':
      icon = '\u{1F3AB}';
      text = `${result.amount} GeoPass Credits`;
      detail = 'Unlock more GeoPass tiers';
      break;
    case 'levelPoints':
      icon = '\u2B50';
      text = `${result.amount} Level Points`;
      detail = 'Progress toward your next level';
      break;
    case 'wildcard':
      icon = '\u{1F0CF}';
      text = WILDCARD_NAMES[result.wildcard] || result.wildcard;
      detail = 'Wildcard added to your inventory';
      break;
    case 'country':
      icon = result.flag || '\u{1F30D}';
      text = result.name || result.countryName || result.countryId;
      detail = result.isDuplicate ? 'You already have this one' : 'A new addition to your collection!';
      break;
    default:
      icon = '\u{1F381}';
      text = 'Reward';
      detail = '';
  }

  return (
    <div className="pack-opening-overlay" onClick={onClose}>
      <div className="pack-opening-card" onClick={(e) => e.stopPropagation()}>
        <div className="pack-result-icon">{icon}</div>
        <div className="pack-result-text">{text}</div>
        {result.type === 'country' && (
          <span className={`pack-result-badge ${result.isDuplicate ? 'duplicate' : 'new'}`}>
            {result.isDuplicate ? 'DUPLICATE' : 'NEW!'}
          </span>
        )}
        <div className="pack-result-detail">{detail}</div>
        <button className="pack-btn" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
