import { useEffect, useState } from 'react';
import PackWalkout from './PackWalkout';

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
    case 'geoPoints': return { icon: '💠', text: `${result.amount} GeoPoints`, detail: 'Added to your balance' };
    case 'levelPoints': return { icon: '⭐', text: `${result.amount} Level Points`, detail: 'Progress toward your next level' };
    case 'levelUpPoints': return { icon: '⬆️', text: `${result.amount} Level Up Points`, detail: 'Upgrade country mastery levels' };
    case 'levelUp': return { icon: '⬆️', text: `+${result.levels || 1} Level${(result.levels || 1) === 1 ? '' : 's'}`, detail: 'Applied to your account' };
    case 'wildcard': return { icon: '🃏', text: WILDCARD_NAMES[result.wildcard] || 'Wildcard', detail: 'Wildcard added — use it in quizzes' };
    case 'country': {
      const bonusText = result.bonusCountries?.length
        ? ` Also added ${result.bonusCountries.map(country => `${country.flag} ${country.name}`).join(', ')}.`
        : '';
      return {
      icon: result.flag || '🌍',
      text: result.name || result.countryId,
      detail: result.special
        ? 'Completion bonus unlocked for collecting every country.'
        : result.isDuplicate ? `You already have this one.${bonusText}` : `A new addition to your collection!${bonusText}`,
    }; }
    default: return { icon: '🎁', text: 'Reward', detail: '' };
  }
}

function getBundleItems(result) {
  const countryItems = result.type === 'country'
    ? [
        { icon: result.flag || '🌍', label: result.name || result.countryId, detail: result.isDuplicate ? 'Country copy' : 'Country added' },
        ...(result.bonusCountries || []).map(country => ({
          icon: country.flag || '🌍',
          label: country.name || country.countryId,
          detail: 'Country added',
        })),
      ]
    : [];

  return [
    { icon: '🪙', label: '5,000 Coins', detail: 'Added to your balance' },
    { icon: '🔄', label: '30 Exchange Tokens', detail: 'Added to Exchange' },
    { icon: '🎫', label: '600 GeoPass Credits', detail: 'GeoPass progress added' },
    { icon: '⬆️', label: '500 Level Up Points', detail: 'Country mastery upgrade points' },
    { icon: '⭐', label: '1,000 Level Points', detail: 'Level progress added' },
    ...countryItems,
  ];
}

export default function PackOpening({ result, onClose, packName, autoOpen = false }) {
  const [opened, setOpened] = useState(autoOpen);
  const [whiteoutDone, setWhiteoutDone] = useState(false);
  const [whiteoutPhase, setWhiteoutPhase] = useState('hidden');
  const [showBundleSummary, setShowBundleSummary] = useState(false);
  const usesWalkout = result.type === 'country' || result.type === 'wildcard';
  const usesBundleSummary = Boolean(result.bundle);
  const whiteoutFadeInMs = 1200;
  const whiteoutHoldMs = 850;
  const whiteoutFadeOutMs = 950;
  const whiteoutDurationMs = whiteoutFadeInMs + whiteoutHoldMs + whiteoutFadeOutMs;

  useEffect(() => {
    if (!opened || !usesWalkout) return undefined;

    const frameId = window.requestAnimationFrame(() => {
      setWhiteoutPhase('visible');
    });

    const exitTimer = window.setTimeout(() => {
      setWhiteoutPhase('fading-out');
    }, whiteoutFadeInMs + whiteoutHoldMs);

    const doneTimer = window.setTimeout(() => {
      setWhiteoutDone(true);
      setWhiteoutPhase('hidden');
    }, whiteoutDurationMs);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [opened, usesWalkout, whiteoutFadeInMs, whiteoutHoldMs, whiteoutDurationMs]);

  const handleOpen = () => {
    setOpened(true);
    setShowBundleSummary(false);
    if (!usesWalkout) return;
    setWhiteoutDone(false);
    setWhiteoutPhase('hidden');
  };

  if (!opened) {
    // Stage 1: Sealed pack — click to open
    return (
      <div className="pack-opening-overlay">
        <div className="pack-sealed" onClick={handleOpen}>
          <div className="pack-sealed-glow" />
          <div className="pack-sealed-icon">📦</div>
          <div className="pack-sealed-label">{packName || 'Pack'}</div>
          <div className="pack-sealed-hint">Tap to open</div>
        </div>
      </div>
    );
  }

  if (showBundleSummary) {
    const items = getBundleItems(result);
    return (
      <div className="pack-opening-overlay" onClick={onClose}>
        <div className="bundle-summary-card" onClick={e => e.stopPropagation()}>
          <div className="bundle-summary-kicker">Mega Bundle</div>
          <h2>Everything added</h2>
          <div className="bundle-summary-list">
            {items.map((item, index) => (
              <div className="bundle-summary-item" key={`${item.label}-${index}`}>
                <span className="bundle-summary-icon">{item.icon}</span>
                <div>
                  <strong>{item.label}</strong>
                  <small>{item.detail}</small>
                </div>
              </div>
            ))}
          </div>
          <button className="pack-btn" onClick={onClose}>Done</button>
        </div>
      </div>
    );
  }

  if (usesWalkout) {
    return (
      <>
        <PackWalkout
          result={result}
          onComplete={usesBundleSummary ? () => setShowBundleSummary(true) : onClose}
          startDelayMs={whiteoutDurationMs}
        />
        {!whiteoutDone && (
          <div className="pack-opening-overlay pack-whiteout-overlay">
            <div
              className={`pack-whiteout-blind ${whiteoutPhase === 'visible' ? 'is-visible' : ''} ${whiteoutPhase === 'fading-out' ? 'is-fading-out' : ''}`}
              style={{
                transitionDuration: `${whiteoutPhase === 'fading-out' ? whiteoutFadeOutMs : whiteoutFadeInMs}ms`,
              }}
            />
          </div>
        )}
      </>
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
