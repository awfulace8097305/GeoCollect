import { useState } from 'react';

const WILDCARD_NAMES = {
  fiftyFifty: '50/50',
  regionReveal: 'Region Reveal',
  timeFreeze: 'Time Freeze',
  skip: 'Skip',
};

function getResultDisplay(result) {
  switch (result.type) {
    case 'coins': return { icon: '🪙', text: `${result.amount} Coins`, detail: 'Added to your balance' };
    case 'exchangeTokens': return { icon: '🔄', text: `${result.amount} Exchange Tokens`, detail: 'Use these in the Exchange shop' };
    case 'geopassCredits': return { icon: '🎫', text: `${result.amount} GeoPass Credits`, detail: 'Unlock more GeoPass tiers' };
    case 'levelPoints': return { icon: '⭐', text: `${result.amount} Level Points`, detail: 'Progress toward your next level' };
    case 'wildcard': return { icon: '🃏', text: WILDCARD_NAMES[result.wildcard] || 'Wildcard', detail: 'Wildcard added — use it in quizzes' };
    case 'country': {
      const name = result.name || result.countryId;
      const capitalized = name.replace(/\b\w/g, c => c.toUpperCase());
      return {
      icon: result.flag || '🌍',
      text: capitalized,
      detail: result.isDuplicate ? 'You already have this one' : 'A new addition to your collection!',
    }; }
    default: return { icon: '🎁', text: 'Reward', detail: '' };
  }
}

export default function PackOpening({ result, onClose, packName }) {
  const [opened, setOpened] = useState(false);

  if (!opened) {
    // Stage 1: Sealed pack — click to open
    return (
      <div className="pack-opening-overlay">
        <div className="pack-sealed" onClick={() => setOpened(true)}>
          <div className="pack-sealed-glow" />
          <div className="pack-sealed-icon">📦</div>
          <div className="pack-sealed-label">{packName || 'Pack'}</div>
          <div className="pack-sealed-hint">Tap to open</div>
        </div>
      </div>
    );
  }

  // Stage 2: Revealed reward
  const { icon, text, detail } = getResultDisplay(result);

  return (
    <div className="pack-opening-overlay" onClick={onClose}>
      <div className="pack-reveal" onClick={e => e.stopPropagation()}>
        <div className="pack-reveal-burst" />
        <div className="pack-result-icon">{icon}</div>
        <div className="pack-result-text">{text}</div>
        {result.type === 'country' && (
          <span className={`pack-result-badge ${result.isDuplicate ? 'duplicate' : 'new'}`}>
            {result.isDuplicate ? 'DUPLICATE' : 'NEW!'}
          </span>
        )}
        <div className="pack-result-detail">{detail}</div>
        <button className="pack-btn" onClick={onClose}>Collect</button>
      </div>
    </div>
  );
}
