import { useEffect, useMemo, useState } from 'react';
import useGameStore, { countriesData, getCanonicalCountryColor, getCountryFlagColors } from '../store/gameStore';
import { getRegionalCountry } from '../utils/mapRegions';
import walkoutSilhouettes from '../data/walkout-silhouettes.json';

const colors = {
  navy: '#1a1a2e',
  navySoft: '#23233a',
  paper: '#faf9f6',
  teal: '#0d9488',
  tealLight: '#5eead4',
  gold: '#d59a2a',
  coral: '#e63946',
  muted: '#64748b',
  border: '#ece7df',
  success: '#16a34a',
};

const wildcardConfigs = {
  fiftyFifty: {
    name: '50/50',
    code: '50',
    icon: '◐',
    accent: '#7c83ff',
    colors: ['#7c83ff', '#eef2ff'],
    clue: 'Two options remain',
  },
  regionReveal: {
    name: 'Region Reveal',
    code: 'RG',
    icon: '⌖',
    accent: colors.teal,
    colors: [colors.teal, '#99f6e4', '#f8fafc'],
    clue: 'Area access granted',
  },
  timeFreeze: {
    name: 'Time Freeze',
    code: 'TF',
    icon: '⏱',
    accent: '#0ea5e9',
    colors: ['#0ea5e9', '#bae6fd', '#1d4ed8'],
    clue: 'Clock hold approved',
  },
  skip: {
    name: 'Skip',
    code: 'SK',
    icon: '↪',
    accent: colors.gold,
    colors: [colors.gold, '#fed7aa', colors.coral],
    clue: 'Clearance bypass',
  },
};

const clamp01 = (value) => Math.max(0, Math.min(1, value));
const easeOut = (value) => 1 - Math.pow(1 - clamp01(value), 3);
const mix = (from, to, amount) => from + (to - from) * amount;
const segment = (seconds, start, end) => easeOut((seconds - start) / (end - start));

function getContinentCode(region = '', countryId = '') {
  if (countryId === 'antarctica') return 'AN';
  if (countryId === 'russia') return Math.random() < 0.5 ? 'EU' : 'AS';
  if (region.includes('Africa')) return 'AF';
  if (region.includes('Europe')) return 'EU';
  if (region.includes('Asia') || region.includes('Middle East')) return 'AS';
  if (region.includes('Oceania') || region.includes('Pacific') || region.includes('Australia')) return 'OC';
  if (region.includes('South America')) return 'SA';
  if (
    region.includes('North America') ||
    region.includes('Central America') ||
    region.includes('Caribbean')
  ) {
    return 'NA';
  }
  return 'GL';
}

function getCountryClue(country) {
  if (!country) {
    return { label: 'Status', value: 'NEW', caption: 'entry verified' };
  }
  if (country.id === 'antarctica') {
    return { label: 'Status', value: 'ICE', caption: 'treaty verified' };
  }
  const source = country.capital || country.largest_city || country.name || 'NEW';
  return {
    label: 'Capital',
    value: source.replace(/[^a-zA-Z]/g, '').slice(0, 3).toUpperCase() || 'NEW',
    caption: 'city match',
  };
}

function getCountryPalette(country) {
  if (!country) return [colors.teal, '#f8fafc', colors.gold];
  const palette = getCountryFlagColors(country.id).filter(Boolean);
  if (palette.length > 0) return palette.slice(0, 5);
  return [getCanonicalCountryColor(country.id), '#f8fafc', colors.tealLight];
}

function getCountryShape(countryId) {
  if (walkoutSilhouettes[countryId]) return walkoutSilhouettes[countryId];
  return 'polygon(18% 46%, 28% 27%, 47% 18%, 66% 24%, 82% 40%, 76% 61%, 58% 76%, 38% 73%, 24% 62%)';
}

function useWalkoutClock(active) {
  const [elapsedMs, setElapsedMs] = useState(0);

  useEffect(() => {
    if (!active) return undefined;
    let frameId = 0;
    const startedAt = performance.now();
    const tick = (now) => {
      setElapsedMs(now - startedAt);
      frameId = window.requestAnimationFrame(tick);
    };
    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [active]);

  return elapsedMs;
}

function useViewportScale(baseSize = 1080, padding = 40) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const updateScale = () => {
      const width = typeof window === 'undefined' ? baseSize : window.innerWidth;
      const height = typeof window === 'undefined' ? baseSize : window.innerHeight;
      const nextScale = Math.min(
        1,
        (width - padding) / baseSize,
        (height - padding) / baseSize
      );
      setScale(Math.max(0.42, nextScale));
    };

    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [baseSize, padding]);

  return scale;
}

function WalkoutButton({ ready, claimed, onClick }) {
  return (
    <button
      className="pack-btn"
      onClick={onClick}
      disabled={!ready || claimed}
      style={{
        marginTop: 26,
        minWidth: 170,
        background: claimed ? colors.success : '#0d9488',
        borderBottomColor: claimed ? '#15803d' : '#0f766e',
      }}
    >
      {claimed ? 'Added' : 'Claim'}
    </button>
  );
}

function CountryRevealCard({ country, isDuplicate, buttonReady, claimed, onClaim, seconds }) {
  const reveal = segment(seconds, 11.1, 11.75);
  const flagPop = segment(seconds, 11.6, 12.15);
  const y = mix(80, 0, reveal);
  const scale = mix(0.9, 1, reveal);
  const flagScale = mix(0.7, 1, flagPop);

  return (
    <div
      style={{
        position: 'absolute',
        right: 110,
        top: 200,
        width: 340,
        minHeight: 458,
        borderRadius: 16,
        background: '#ffffff',
        border: `3px solid ${colors.border}`,
        borderBottom: `8px solid ${colors.border}`,
        transform: `translateY(${y}px) scale(${scale})`,
        opacity: reveal,
        zIndex: 9,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '42px 34px',
        boxSizing: 'border-box',
        boxShadow: '0 20px 50px rgba(26,26,46,0.18)',
      }}
    >
      <div style={{ color: colors.teal, fontSize: 17, fontWeight: 900, letterSpacing: 4, textTransform: 'uppercase' }}>
        {isDuplicate ? 'Country Copy' : 'New Country'}
      </div>
      <div
        style={{
          fontSize: 116,
          lineHeight: 1,
          marginTop: 24,
          transform: `scale(${flagScale})`,
          filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.12))',
        }}
      >
        {country?.flag || '🌍'}
      </div>
      <div
        style={{
          fontSize: (country?.name || '').length > 10 ? 40 : 52,
          fontWeight: 900,
          color: colors.navy,
          marginTop: 22,
          textAlign: 'center',
          lineHeight: 1.12,
          width: '100%',
        }}
      >
        {country?.name || 'Unknown'}
      </div>
      <div
        style={{
          marginTop: 16,
          borderRadius: 999,
          padding: '8px 18px',
          background: isDuplicate ? 'rgba(245,158,11,0.12)' : 'rgba(34,197,94,0.12)',
          color: isDuplicate ? colors.gold : colors.success,
          border: `2px solid ${isDuplicate ? 'rgba(245,158,11,0.24)' : 'rgba(34,197,94,0.24)'}`,
          fontSize: 18,
          fontWeight: 900,
        }}
      >
        {isDuplicate ? 'DUPLICATE' : 'NEW'}
      </div>
      <WalkoutButton ready={buttonReady} claimed={claimed} onClick={onClaim} />
    </div>
  );
}

function WildcardRevealCard({ config, buttonReady, claimed, onClaim, seconds }) {
  const reveal = segment(seconds, 11.1, 11.75);
  const iconPop = segment(seconds, 11.55, 12.1);
  const y = mix(80, 0, reveal);
  const scale = mix(0.9, 1, reveal);
  const iconScale = mix(0.75, 1, iconPop);

  return (
    <div
      style={{
        position: 'absolute',
        right: 110,
        top: 200,
        width: 340,
        minHeight: 458,
        borderRadius: 16,
        background: '#ffffff',
        border: `3px solid ${colors.border}`,
        borderBottom: `8px solid ${colors.border}`,
        transform: `translateY(${y}px) scale(${scale})`,
        opacity: reveal,
        zIndex: 9,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '42px 34px',
        boxSizing: 'border-box',
        boxShadow: '0 20px 50px rgba(26,26,46,0.18)',
      }}
    >
      <div style={{ color: config.accent, fontSize: 17, fontWeight: 900, letterSpacing: 4, textTransform: 'uppercase' }}>
        Wildcard Found
      </div>
      <div
        style={{
          fontSize: 104,
          lineHeight: 1,
          marginTop: 32,
          color: config.accent,
          transform: `scale(${iconScale})`,
          filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.1))',
        }}
      >
        {config.icon}
      </div>
      <div
        style={{
          fontSize: config.name.length > 11 ? 38 : 48,
          fontWeight: 900,
          color: colors.navy,
          marginTop: 24,
          textAlign: 'center',
          lineHeight: 1.12,
          width: '100%',
        }}
      >
        {config.name}
      </div>
      <div
        style={{
          marginTop: 18,
          borderRadius: 999,
          padding: '8px 18px',
          background: `${config.accent}12`,
          color: config.accent,
          border: `2px solid ${config.accent}33`,
          fontSize: 16,
          fontWeight: 900,
        }}
      >
        {config.clue}
      </div>
      <WalkoutButton ready={buttonReady} claimed={claimed} onClick={onClaim} />
    </div>
  );
}

export default function PackWalkout({ result, onComplete, startDelayMs = 0 }) {
  const mapRegion = useGameStore((state) => state.mapRegionOverride || state.mapRegion);
  const elapsedMs = useWalkoutClock(true);
  const stageScale = useViewportScale();
  const [claimed, setClaimed] = useState(false);
  const delayedMs = Math.max(0, elapsedMs - startDelayMs);
  const seconds = delayedMs / 1000;
  const buttonReady = seconds >= 12.25;

  const country = useMemo(() => {
    if (result.type !== 'country') return null;
    const baseCountry = countriesData.countries.find((entry) => entry.id === result.countryId);
    return getRegionalCountry(baseCountry, mapRegion);
  }, [mapRegion, result]);

  const countryMeta = useMemo(() => {
    if (!country) return null;
    return {
      country,
      continentCode: getContinentCode(country.region, country.id),
      countryCode: country.alpha2 || result.countryId?.slice(0, 2)?.toUpperCase() || '??',
      palette: getCountryPalette(country),
      clue: getCountryClue(country),
      shape: getCountryShape(country.id),
    };
  }, [country, result.countryId]);

  const wildcardMeta = useMemo(() => {
    if (result.type !== 'wildcard') return null;
    return wildcardConfigs[result.wildcard] || wildcardConfigs.skip;
  }, [result]);

  const beam = segment(seconds, 2.25, 9.15);
  const beamOpacity = clamp01((seconds - 2.1) / 0.25) * clamp01((9.45 - seconds) / 0.35);
  const pagesReveal = segment(seconds, 1.35, 2.3);
  const pagesSettle = segment(seconds, 2.3, 3.0);
  const coverEnter = segment(seconds, 0.15, 1.05);
  const coverOpen = segment(seconds, 1.25, 2.1);
  const stampShow = segment(seconds, 3.25, 3.8);
  const stampOpacity = clamp01((seconds - 3.15) / 0.2) * clamp01((10.3 - seconds) / 0.35);
  const inkShow = segment(seconds, 4.35, 4.85);
  const inkFill = segment(seconds, 4.9, 6.05);
  const inkOpacity = clamp01((seconds - 4.25) / 0.25) * clamp01((9.8 - seconds) / 0.45);
  const codeShow = segment(seconds, 5.85, 6.35);
  const codeOpacity = clamp01((seconds - 5.75) / 0.25) * clamp01((9.95 - seconds) / 0.4);
  const extraShow = segment(seconds, 8.45, 9.0);
  const extraOpacity = clamp01((seconds - 8.35) / 0.25) * clamp01((10.35 - seconds) / 0.35);
  const silhouetteShow = segment(seconds, 7.15, 7.75);
  const silhouetteOpacity = 0.42 * clamp01((seconds - 7.05) / 0.25) * clamp01((9.75 - seconds) / 0.45);
  const silhouetteScan = segment(seconds, 7.45, 8.55);
  const holdOpacity = 0.42 * clamp01((seconds - 9.75) / 0.2) * clamp01((11.05 - seconds) / 0.25);
  const glow = 0.24 + Math.sin(seconds * 1.7) * 0.04;

  const codeValue = useMemo(() => {
    const full = result.type === 'country' ? (countryMeta?.countryCode || '??') : wildcardMeta?.code || '??';
    if (seconds < 6.55) return '??';
    if (seconds < 7.25) return `${full[0]}?`;
    return full;
  }, [countryMeta?.countryCode, result.type, seconds, wildcardMeta?.code]);

  const handleClaim = () => {
    if (!buttonReady || claimed) return;
    setClaimed(true);
    window.setTimeout(() => {
      onComplete?.();
    }, 1100);
  };

  const revealCard = result.type === 'country'
    ? (
      <CountryRevealCard
        country={countryMeta?.country}
        isDuplicate={Boolean(result.isDuplicate)}
        buttonReady={buttonReady}
        claimed={claimed}
        onClaim={handleClaim}
        seconds={seconds}
      />
    )
    : (
      <WildcardRevealCard
        config={wildcardMeta}
        buttonReady={buttonReady}
        claimed={claimed}
        onClaim={handleClaim}
        seconds={seconds}
      />
    );

  const stampAccent = result.type === 'country' ? colors.coral : wildcardMeta?.accent || colors.gold;
  const stampMain = result.type === 'country' ? countryMeta?.continentCode : wildcardMeta?.code;
  const stampTop = result.type === 'country' ? 'Geo Entry' : 'Special';
  const stampBottom = result.type === 'country' ? 'Cleared' : 'Issued';
  const topGlowColor = result.type === 'country' ? `${colors.tealLight}` : `${wildcardMeta?.accent || colors.tealLight}`;
  const stripColors = result.type === 'country' ? (countryMeta?.palette || []) : (wildcardMeta?.colors || []);
  const extraClue = result.type === 'country'
    ? countryMeta?.clue
    : {
        label: 'Permit',
        value: wildcardMeta?.code || 'WC',
        caption: 'effect verified',
      };

  const sceneOpacity = clamp01((seconds - 0.35) / 0.45);

  return (
    <div
      className="pack-opening-overlay"
      style={{
        background: 'rgba(10, 10, 18, 0.94)',
        backdropFilter: 'blur(4px)',
      }}
    >
      <div
        style={{
          position: 'relative',
          width: 1080,
          height: 1080,
          background: colors.navy,
          borderRadius: 24,
          overflow: 'hidden',
          boxShadow: '0 30px 80px rgba(0,0,0,0.45)',
          fontFamily: 'Outfit, Arial, sans-serif',
          transform: `scale(${stageScale})`,
          transformOrigin: 'center center',
          opacity: sceneOpacity,
        }}
      >
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 42%, rgba(94,234,212,${glow}), transparent 42%), radial-gradient(circle at 50% 42%, ${topGlowColor}22, transparent 55%)`,
          }}
        />

        <img
          src="/geocollect-logo-passport-v2.png"
          alt="GeoCollect"
          style={{
            position: 'absolute',
            top: 34,
            left: 36,
            width: 190,
            height: 'auto',
            zIndex: 10,
            opacity: clamp01((seconds - 0.35) / 0.5),
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 560,
            height: 720,
            borderRadius: 28,
            background: colors.navy,
            border: `3px solid ${colors.gold}`,
            boxShadow: '0 34px 90px rgba(0,0,0,0.36), inset 0 0 0 12px rgba(213,154,42,0.08)',
            transform: `translate(calc(-50% - ${mix(0, 90, coverOpen)}px), calc(-50% + ${mix(70, 0, coverEnter)}px)) scale(${mix(0.82, 1, coverEnter)}) perspective(900px) rotateY(${mix(0, -78, coverOpen)}deg)`,
            transformOrigin: 'left center',
            opacity: clamp01((seconds - 0.05) / 0.2) * clamp01((2.55 - seconds) / 0.65),
            zIndex: 4,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              width: 390,
              height: 540,
              border: '2px solid rgba(213,154,42,0.42)',
              borderRadius: 18,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              color: colors.gold,
              letterSpacing: 3,
              fontWeight: 900,
              textTransform: 'uppercase',
            }}
          >
            <img src="/geocollect-logo-passport-v2.png" alt="" style={{ width: 312, height: 'auto', marginBottom: 14 }} />
            <div style={{ fontSize: 25, marginTop: 14, opacity: 0.8 }}>Passport</div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 860,
            height: 620,
            borderRadius: 26,
            background: colors.paper,
            border: `3px solid ${colors.border}`,
            boxShadow: `0 28px 70px rgba(0,0,0,${mix(0.24, 0.14, pagesSettle)})`,
            transform: `translate(-50%, calc(-50% + ${mix(40, 0, pagesReveal)}px)) scaleX(${mix(0.46, 1, pagesReveal)})`,
            opacity: pagesReveal,
            overflow: 'hidden',
            zIndex: 5,
          }}
        >
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background: 'linear-gradient(90deg, rgba(26,26,46,0.06), transparent 48%, rgba(26,26,46,0.12) 50%, transparent 52%, rgba(26,26,46,0.06))',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: 54,
              top: 48,
              color: 'rgba(26,26,46,0.18)',
              fontSize: 24,
              fontWeight: 800,
              textTransform: 'uppercase',
              letterSpacing: 5,
            }}
          >
            Entry Record
          </div>
          {Array.from({ length: 9 }).map((_, index) => (
            <div
              key={index}
              style={{
                position: 'absolute',
                left: 58,
                top: 116 + index * 44,
                width: 310,
                height: 2,
                background: 'rgba(26,26,46,0.08)',
              }}
            />
          ))}
        </div>

        <div
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: 130,
            height: 660,
            transform: `translate(calc(-50% + ${mix(-360, 360, beam)}px), -50%) rotate(10deg)`,
            opacity: beamOpacity,
            background: 'linear-gradient(90deg, transparent, rgba(94,234,212,0.95), transparent)',
            filter: 'blur(5px)',
            zIndex: 7,
          }}
        />

        <div
          style={{
            position: 'absolute',
            left: 174,
            top: 240,
            width: 250,
            height: 178,
            border: `9px double ${stampAccent}`,
            borderRadius: 999,
            opacity: stampOpacity,
            transform: `rotate(-12deg) scale(${mix(2.2, 1, stampShow)})`,
            color: stampAccent,
            zIndex: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexDirection: 'column',
            textTransform: 'uppercase',
            fontWeight: 900,
          }}
        >
          <div style={{ fontSize: 22, letterSpacing: 4 }}>{stampTop}</div>
          <div style={{ fontSize: 72, lineHeight: 1 }}>{stampMain}</div>
          <div style={{ fontSize: 20, letterSpacing: 5 }}>{stampBottom}</div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 122,
            bottom: 134,
            width: 306,
            height: 104,
            borderRadius: 14,
            background: '#ffffff',
            border: `3px solid ${colors.border}`,
            borderBottom: `7px solid ${colors.border}`,
            padding: '18px 16px',
            boxSizing: 'border-box',
            opacity: inkOpacity,
            transform: `translateY(${mix(24, 0, inkShow)}px)`,
            zIndex: 8,
          }}
        >
          <div
            style={{
              color: colors.muted,
              fontSize: 14,
              fontWeight: 900,
              letterSpacing: 3,
              textTransform: 'uppercase',
              marginBottom: 14,
            }}
          >
            Ink Test
          </div>
          <div
            style={{
              width: 268,
              height: 24,
              borderRadius: 999,
              overflow: 'hidden',
              border: '2px solid rgba(26,26,46,0.08)',
              background: '#ffffff',
            }}
          >
            <div
              style={{
                width: mix(0, 268, inkFill),
                height: '100%',
                display: 'flex',
              }}
            >
              {stripColors.map((color, index) => (
                <div
                  key={`${color}-${index}`}
                  style={{
                    flex: 1,
                    background: color,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div
          style={{
            position: 'absolute',
            left: 536,
            top: 136,
            width: 308,
            height: 148,
            borderRadius: 14,
            background: '#ffffff',
            border: `3px solid ${colors.border}`,
            borderBottom: `7px solid ${colors.border}`,
            opacity: codeOpacity,
            transform: `translateX(${mix(34, 0, codeShow)}px)`,
            zIndex: 8,
            boxShadow: `0 0 34px rgba(94,234,212,${mix(0.18, 0.5, segment(seconds, 5.95, 7.25))})`,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            padding: '22px 28px',
            boxSizing: 'border-box',
          }}
        >
          <div style={{ color: colors.muted, fontSize: 14, fontWeight: 900, letterSpacing: 3, textTransform: 'uppercase' }}>
            {result.type === 'country' ? 'Country Code' : 'Permit Code'}
          </div>
          <div
            style={{
              marginTop: 12,
              color: colors.navy,
              fontSize: 68,
              fontWeight: 900,
              letterSpacing: 13,
              lineHeight: 1,
            }}
          >
            {codeValue}
          </div>
        </div>

        {result.type === 'country' && (
          <div
            style={{
              position: 'absolute',
              right: 170,
              bottom: 150,
              width: 210,
              height: 210,
              opacity: silhouetteOpacity,
              transform: `rotate(-7deg) scale(${mix(0.82, 1, silhouetteShow)})`,
              zIndex: 8,
            }}
          >
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background: colors.teal,
                clipPath: countryMeta?.shape,
                boxShadow: 'inset 0 0 0 9px rgba(255,255,255,0.18)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                left: mix(-20, 184, silhouetteScan),
                top: 0,
                width: 34,
                height: 210,
                background: 'linear-gradient(90deg, transparent, rgba(94,234,212,1), transparent)',
                filter: 'blur(4px)',
              }}
            />
            <div
              style={{
                position: 'absolute',
                inset: -10,
                border: `4px dashed ${colors.teal}`,
                borderRadius: 18,
              }}
            />
          </div>
        )}

        <div
          style={{
            position: 'absolute',
            left: 168,
            bottom: 330,
            width: 250,
            height: 134,
            borderRadius: 18,
            border: `7px double ${result.type === 'country' ? colors.gold : wildcardMeta?.accent || colors.gold}`,
            color: result.type === 'country' ? colors.gold : wildcardMeta?.accent || colors.gold,
            background: 'rgba(250,249,246,0.58)',
            opacity: extraOpacity,
            transform: `rotate(8deg) scale(${mix(1.8, 1, extraShow)})`,
            zIndex: 8,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textTransform: 'uppercase',
            fontWeight: 900,
          }}
        >
          <div style={{ fontSize: 18, letterSpacing: 4 }}>{extraClue?.label}</div>
          <div style={{ fontSize: 54, lineHeight: 1.05 }}>{extraClue?.value}</div>
          <div style={{ fontSize: 15, letterSpacing: 3 }}>{extraClue?.caption}</div>
        </div>

        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(circle at 50% 42%, transparent 20%, rgba(26,26,46,${holdOpacity}) 74%)`,
            zIndex: 9,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              color: result.type === 'country' ? colors.tealLight : wildcardMeta?.accent || colors.tealLight,
              fontSize: 24,
              fontWeight: 900,
              letterSpacing: 6,
              textTransform: 'uppercase',
              opacity: clamp01((seconds - 9.95) / 0.2) * clamp01((11.0 - seconds) / 0.25),
              transform: `translateY(${mix(14, 0, segment(seconds, 9.95, 10.35))}px)`,
            }}
          >
            Document matched
          </div>
        </div>

        {revealCard}
      </div>
    </div>
  );
}
