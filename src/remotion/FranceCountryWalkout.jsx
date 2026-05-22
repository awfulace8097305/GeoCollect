import {
  AbsoluteFill,
  Easing,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';

const colors = {
  navy: '#1a1a2e',
  paper: '#faf9f6',
  teal: '#0d9488',
  tealLight: '#5eead4',
  gold: '#f59e0b',
  coral: '#e63946',
  muted: '#64748b',
  border: '#eeeeee',
};

const clamp = {
  extrapolateLeft: 'clamp',
  extrapolateRight: 'clamp',
};

const passportWordmark = staticFile('geocollect-logo-passport-v2.png');

const franceConfig = {
  name: 'France',
  flag: '🇫🇷',
  continentCode: 'EU',
  countryCode: 'FR',
  flagColors: ['#0055a4', '#f8fafc', '#ef4135'],
  silhouettePath: 'polygon(45% 4%, 60% 11%, 69% 7%, 76% 18%, 88% 22%, 83% 38%, 93% 52%, 78% 62%, 81% 78%, 64% 88%, 53% 80%, 41% 94%, 29% 78%, 13% 76%, 20% 57%, 8% 45%, 24% 34%, 22% 19%, 36% 17%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'EUR',
    caption: 'zone verified',
  },
};

const usaConfig = {
  name: 'USA',
  flag: '🇺🇸',
  continentCode: 'NA',
  countryCode: 'US',
  flagColors: ['#b22234', '#f8fafc', '#3c3b6e'],
  silhouettePath: 'polygon(4% 45%, 12% 34%, 26% 32%, 34% 26%, 48% 30%, 58% 25%, 74% 30%, 88% 38%, 96% 50%, 85% 58%, 72% 56%, 62% 66%, 50% 61%, 38% 66%, 27% 58%, 16% 60%, 9% 53%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'USD',
    caption: 'zone verified',
  },
};

const japanConfig = {
  name: 'Japan',
  flag: '🇯🇵',
  continentCode: 'AS',
  countryCode: 'JP',
  flagColors: ['#f8fafc', '#bc002d'],
  silhouettePath: 'polygon(49% 6%, 60% 15%, 58% 27%, 67% 38%, 60% 48%, 67% 58%, 57% 70%, 59% 88%, 45% 94%, 38% 78%, 28% 70%, 36% 58%, 30% 44%, 38% 35%, 35% 20%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'JPY',
    caption: 'zone verified',
  },
};

const southAfricaConfig = {
  name: 'South Africa',
  flag: '🇿🇦',
  continentCode: 'AF',
  countryCode: 'ZA',
  flagColors: ['#007a4d', '#ffb612', '#000000', '#de3831', '#f8fafc', '#002395'],
  silhouettePath: 'polygon(35% 8%, 51% 12%, 62% 23%, 74% 26%, 88% 43%, 82% 60%, 70% 72%, 57% 76%, 44% 92%, 31% 81%, 20% 62%, 13% 48%, 21% 31%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'ZAR',
    caption: 'zone verified',
  },
};

const brazilConfig = {
  name: 'Brazil',
  flag: '🇧🇷',
  continentCode: 'SA',
  countryCode: 'BR',
  flagColors: ['#009c3b', '#ffdf00', '#002776', '#f8fafc'],
  silhouettePath: 'polygon(42% 6%, 58% 11%, 71% 19%, 78% 34%, 91% 45%, 79% 57%, 76% 72%, 62% 83%, 56% 96%, 42% 87%, 34% 72%, 20% 62%, 12% 47%, 23% 35%, 27% 18%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'BRL',
    caption: 'zone verified',
  },
};

const australiaConfig = {
  name: 'Australia',
  flag: '🇦🇺',
  continentCode: 'OC',
  countryCode: 'AU',
  flagColors: ['#00008b', '#f8fafc', '#e4002b'],
  silhouettePath: 'polygon(10% 55%, 18% 40%, 32% 32%, 49% 34%, 62% 42%, 73% 36%, 88% 49%, 82% 66%, 65% 72%, 51% 68%, 38% 78%, 22% 70%)',
  longReveal: true,
  extraClue: {
    label: 'Currency',
    value: 'AUD',
    caption: 'zone verified',
  },
};

const antarcticaConfig = {
  name: 'Antarctica',
  flag: '🇦🇶',
  continentCode: 'AN',
  countryCode: 'AQ',
  flagColors: ['#dff4ff', '#8fd3ff', '#f8fafc', '#5aa9e6'],
  silhouettePath:
    'polygon(8% 52%, 18% 40%, 34% 32%, 48% 28%, 63% 30%, 78% 38%, 92% 50%, 83% 58%, 73% 60%, 68% 68%, 56% 66%, 50% 78%, 42% 67%, 31% 69%, 21% 62%, 12% 60%)',
  longReveal: true,
  extraClue: {
    label: 'Status',
    value: 'ICE',
    caption: 'treaty verified',
  },
};

const wildcardConfigs = {
  fiftyFifty: {
    id: 'FiftyFiftyWildcardWalkout',
    name: '50/50',
    icon: '◐',
    permitCode: '50',
    clue: 'Two options remain',
    accent: '#6366f1',
    colors: ['#6366f1', '#f8fafc'],
  },
  regionReveal: {
    id: 'RegionRevealWildcardWalkout',
    name: 'Region Reveal',
    icon: '⌖',
    permitCode: 'RG',
    clue: 'Area access granted',
    accent: colors.teal,
    colors: [colors.teal, '#99f6e4', '#f8fafc'],
  },
  timeFreeze: {
    id: 'TimeFreezeWildcardWalkout',
    name: 'Time Freeze',
    icon: '⏱',
    permitCode: 'TF',
    clue: 'Clock hold approved',
    accent: '#0ea5e9',
    colors: ['#0ea5e9', '#bae6fd', '#f8fafc', '#1d4ed8'],
  },
  skip: {
    id: 'SkipWildcardWalkout',
    name: 'Skip',
    icon: '↪',
    permitCode: 'SK',
    clue: 'Clearance bypass',
    accent: colors.gold,
    colors: [colors.gold, '#fed7aa', colors.coral],
  },
};

function ease(frame, start, end) {
  return interpolate(frame, [start, end], [0, 1], {
    ...clamp,
    easing: Easing.bezier(0.16, 1, 0.3, 1),
  });
}

const defaultCountryTimeline = {
  scannerStart: 2.05,
  scannerEnd: 6.25,
  scannerFadeOut: 6.45,
  stampStart: 2.75,
  stampFadeOutStart: 7.35,
  stampFadeOutEnd: 7.7,
  inkShow: 3.55,
  inkFill: 4.0,
  inkFillEnd: 4.95,
  inkFadeStart: 6.85,
  inkFadeEnd: 7.25,
  codeShow: 4.75,
  codeFirst: 5.35,
  codeSecond: 5.85,
  codeFadeStart: 7.0,
  codeFadeEnd: 7.35,
  silhouetteShow: 5.95,
  silhouetteScanStart: 6.15,
  silhouetteScanEnd: 6.95,
  silhouetteFadeStart: 6.75,
  silhouetteFadeEnd: 7.15,
  extraShow: 0,
  extraFadeStart: 0,
  extraFadeEnd: 0,
  holdStart: 0,
  holdEnd: 0,
  revealShow: 7.05,
  flagPop: 7.55,
  approvedShow: 7.9,
  pressStart: 8.65,
  pressEnd: 8.9,
  addedAt: 8.95,
  glowMiddleFrame: 142,
  glowEndFrame: 285,
};

const longCountryTimeline = {
  ...defaultCountryTimeline,
  scannerStart: 2.25,
  scannerEnd: 9.15,
  scannerFadeOut: 9.4,
  stampStart: 3.25,
  stampFadeOutStart: 10.0,
  stampFadeOutEnd: 10.35,
  inkShow: 4.35,
  inkFill: 4.9,
  inkFillEnd: 6.05,
  inkFadeStart: 9.35,
  inkFadeEnd: 9.8,
  codeShow: 5.85,
  codeFirst: 6.55,
  codeSecond: 7.25,
  codeFadeStart: 9.55,
  codeFadeEnd: 9.95,
  silhouetteShow: 7.15,
  silhouetteScanStart: 7.45,
  silhouetteScanEnd: 8.55,
  silhouetteFadeStart: 9.15,
  silhouetteFadeEnd: 9.75,
  extraShow: 8.45,
  extraFadeStart: 10.0,
  extraFadeEnd: 10.35,
  holdStart: 9.75,
  holdEnd: 10.9,
  revealShow: 11.1,
  flagPop: 11.65,
  approvedShow: 12.25,
  pressStart: 12.8,
  pressEnd: 13.05,
  addedAt: 13.1,
  glowMiddleFrame: 202,
  glowEndFrame: 405,
};

function PassportCover({ frame, fps }) {
  const enter = ease(frame, 0.15 * fps, 1.05 * fps);
  const open = ease(frame, 1.25 * fps, 2.1 * fps);
  const y = interpolate(enter, [0, 1], [70, 0]);
  const x = interpolate(open, [0, 1], [0, -90]);
  const scale = interpolate(enter, [0, 1], [0.82, 1]);
  const rotateY = interpolate(open, [0, 1], [0, -78]);
  const fadeIn = interpolate(frame, [0, 0.25 * fps], [0, 1], clamp);
  const fadeOut = interpolate(frame, [1.9 * fps, 2.55 * fps], [1, 0], clamp);
  const opacity = fadeIn * fadeOut;

  return (
    <div
      style={{
        position: 'absolute',
        width: 560,
        height: 720,
        borderRadius: 28,
        background: colors.navy,
        border: `3px solid ${colors.gold}`,
        boxShadow: `0 34px 90px rgba(0,0,0,0.36), inset 0 0 0 12px rgba(245,158,11,0.08)`,
        transform: `translate(${x}px, ${y}px) scale(${scale}) perspective(900px) rotateY(${rotateY}deg)`,
        transformOrigin: 'left center',
        opacity,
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
          border: `2px solid rgba(245,158,11,0.42)`,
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
        <Img
          src={passportWordmark}
          style={{
            width: 312,
            height: 'auto',
            marginBottom: 14,
          }}
        />
        <div style={{ fontSize: 25, marginTop: 14, opacity: 0.75 }}>Passport</div>
      </div>
    </div>
  );
}

function PassportPages({ frame, fps }) {
  const reveal = ease(frame, 1.35 * fps, 2.3 * fps);
  const settle = ease(frame, 2.3 * fps, 3.0 * fps);
  const y = interpolate(reveal, [0, 1], [40, 0]);
  const scaleX = interpolate(reveal, [0, 1], [0.46, 1]);
  const shadow = interpolate(settle, [0, 1], [0.24, 0.14]);

  return (
    <div
      style={{
        position: 'absolute',
        width: 860,
        height: 620,
        borderRadius: 26,
        background: colors.paper,
        border: `3px solid ${colors.border}`,
        boxShadow: `0 28px 70px rgba(0,0,0,${shadow})`,
        transform: `translateY(${y}px) scaleX(${scaleX})`,
        transformOrigin: 'center',
        opacity: reveal,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(90deg, rgba(26,26,46,0.06), transparent 48%, rgba(26,26,46,0.12) 50%, transparent 52%, rgba(26,26,46,0.06))',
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
  );
}

function Scanner({ frame, fps, timeline }) {
  const pass = ease(frame, timeline.scannerStart * fps, timeline.scannerEnd * fps);
  const opacity = interpolate(
    frame,
    [(timeline.scannerStart - 0.15) * fps, timeline.scannerStart * fps, (timeline.scannerEnd - 0.1) * fps, timeline.scannerFadeOut * fps],
    [0, 1, 1, 0],
    clamp
  );
  const x = interpolate(pass, [0, 1], [-360, 360]);

  return (
    <div
      style={{
        position: 'absolute',
        width: 130,
        height: 660,
        transform: `translateX(${x}px) rotate(10deg)`,
        opacity,
        background: `linear-gradient(90deg, transparent, ${colors.tealLight}, transparent)`,
        filter: 'blur(5px)',
        zIndex: 5,
      }}
    />
  );
}

function ContinentStamp({ frame, fps, continentCode, timeline }) {
  const stamp = ease(frame, timeline.stampStart * fps, (timeline.stampStart + 0.5) * fps);
  const impact = interpolate(stamp, [0, 0.78, 1], [2.2, 0.88, 1]);
  const opacity = interpolate(frame, [(timeline.stampStart - 0.1) * fps, (timeline.stampStart + 0.2) * fps, timeline.stampFadeOutStart * fps, timeline.stampFadeOutEnd * fps], [0, 1, 1, 0.26], clamp);

  return (
    <div
      style={{
        position: 'absolute',
        left: 174,
        top: 240,
        width: 250,
        height: 178,
        border: `9px double ${colors.coral}`,
        borderRadius: 999,
        opacity,
        transform: `rotate(-12deg) scale(${impact})`,
        color: colors.coral,
        zIndex: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        textTransform: 'uppercase',
        fontWeight: 900,
      }}
    >
      <div style={{ fontSize: 22, letterSpacing: 4 }}>Geo Entry</div>
      <div style={{ fontSize: 76, lineHeight: 1 }}>{continentCode}</div>
      <div style={{ fontSize: 20, letterSpacing: 5 }}>Cleared</div>
    </div>
  );
}

function FlagColorStrip({ frame, fps, flagColors, timeline }) {
  const show = ease(frame, timeline.inkShow * fps, (timeline.inkShow + 0.5) * fps);
  const fill = ease(frame, timeline.inkFill * fps, timeline.inkFillEnd * fps);
  const opacity = interpolate(frame, [(timeline.inkShow - 0.1) * fps, (timeline.inkShow + 0.2) * fps, timeline.inkFadeStart * fps, timeline.inkFadeEnd * fps], [0, 1, 1, 0], clamp);
  const width = interpolate(fill, [0, 1], [0, 268]);

  return (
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
        opacity,
        transform: `translateY(${interpolate(show, [0, 1], [24, 0])}px)`,
        zIndex: 6,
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
          border: '2px solid #e5e7eb',
        }}
      >
        <div
          style={{
            width,
            height: '100%',
            display: 'flex',
          }}
        >
          {flagColors.map((color, index) => (
            <div
              key={`${color}-${index}`}
              style={{
                flex: 1,
                background: color,
                borderLeft: index === 0 ? 'none' : '2px solid #e5e7eb',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function CountryCodeScanner({ frame, fps, countryCode, timeline }) {
  const show = ease(frame, timeline.codeShow * fps, (timeline.codeShow + 0.5) * fps);
  const opacity = interpolate(frame, [(timeline.codeShow - 0.1) * fps, (timeline.codeShow + 0.2) * fps, timeline.codeFadeStart * fps, timeline.codeFadeEnd * fps], [0, 1, 1, 0], clamp);
  const step = frame < timeline.codeFirst * fps ? '??' : frame < timeline.codeSecond * fps ? `${countryCode[0]}?` : countryCode;
  const glow = interpolate(frame, [(timeline.codeShow + 0.1) * fps, timeline.codeSecond * fps, (timeline.codeSecond + 0.6) * fps], [0.18, 0.5, 0.2], clamp);

  return (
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
        opacity,
        transform: `translateX(${interpolate(show, [0, 1], [34, 0])}px)`,
        zIndex: 6,
        boxShadow: `0 0 34px rgba(94,234,212,${glow})`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '22px 28px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          color: colors.muted,
          fontSize: 14,
          fontWeight: 900,
          letterSpacing: 3,
          textTransform: 'uppercase',
        }}
      >
        Country Code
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
        {step}
      </div>
    </div>
  );
}

function CountrySilhouette({ frame, fps, silhouettePath, timeline }) {
  const show = ease(frame, timeline.silhouetteShow * fps, (timeline.silhouetteShow + 0.6) * fps);
  const opacity = interpolate(frame, [(timeline.silhouetteShow - 0.15) * fps, (timeline.silhouetteShow + 0.23) * fps, timeline.silhouetteFadeStart * fps, timeline.silhouetteFadeEnd * fps], [0, 0.42, 0.42, 0], clamp);
  const scan = ease(frame, timeline.silhouetteScanStart * fps, timeline.silhouetteScanEnd * fps);

  return (
    <div
      style={{
        position: 'absolute',
        right: 170,
        bottom: 150,
        width: 210,
        height: 210,
        opacity,
        transform: `rotate(-7deg) scale(${interpolate(show, [0, 1], [0.82, 1])})`,
        zIndex: 6,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: colors.teal,
          clipPath: silhouettePath,
          boxShadow: 'inset 0 0 0 9px rgba(255,255,255,0.18)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          left: interpolate(scan, [0, 1], [-20, 184]),
          top: 0,
          width: 34,
          height: 210,
          background: `linear-gradient(90deg, transparent, ${colors.tealLight}, transparent)`,
          filter: 'blur(4px)',
          opacity: interpolate(frame, [(timeline.silhouetteScanEnd - 0.1) * fps, timeline.silhouetteFadeEnd * fps], [1, 0], clamp),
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
  );
}

function ExtraClueStamp({ frame, fps, clue, timeline }) {
  if (!clue) return null;
  const show = ease(frame, timeline.extraShow * fps, (timeline.extraShow + 0.55) * fps);
  const opacity = interpolate(frame, [(timeline.extraShow - 0.1) * fps, (timeline.extraShow + 0.25) * fps, timeline.extraFadeStart * fps, timeline.extraFadeEnd * fps], [0, 1, 1, 0], clamp);
  const scale = interpolate(show, [0, 0.82, 1], [1.8, 0.92, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        left: 168,
        bottom: 330,
        width: 250,
        height: 134,
        borderRadius: 18,
        border: `7px double ${colors.gold}`,
        color: colors.gold,
        background: 'rgba(250,249,246,0.58)',
        opacity,
        transform: `rotate(8deg) scale(${scale})`,
        zIndex: 7,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textTransform: 'uppercase',
        fontWeight: 900,
      }}
    >
      <div style={{ fontSize: 18, letterSpacing: 4 }}>{clue.label}</div>
      <div style={{ fontSize: 54, lineHeight: 1.05 }}>{clue.value}</div>
      <div style={{ fontSize: 15, letterSpacing: 3 }}>{clue.caption}</div>
    </div>
  );
}

function TensionHold({ frame, fps, timeline }) {
  if (!timeline.holdStart) return null;
  const opacity = interpolate(
    frame,
    [timeline.holdStart * fps, (timeline.holdStart + 0.2) * fps, timeline.holdEnd * fps, (timeline.holdEnd + 0.35) * fps],
    [0, 0.42, 0.42, 0],
    clamp
  );
  const textOpacity = interpolate(
    frame,
    [timeline.holdStart * fps, (timeline.holdStart + 0.2) * fps, timeline.holdEnd * fps, (timeline.holdEnd + 0.25) * fps],
    [0, 1, 1, 0],
    clamp
  );

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        background: `radial-gradient(circle at 50% 42%, transparent 20%, rgba(26,26,46,${opacity}) 74%)`,
        opacity: 1,
        zIndex: 9,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'none',
      }}
    >
      <div
        style={{
          color: colors.tealLight,
          fontSize: 24,
          fontWeight: 900,
          letterSpacing: 6,
          textTransform: 'uppercase',
          opacity: textOpacity,
          transform: `translateY(${interpolate(textOpacity, [0, 1], [14, 0])}px)`,
        }}
      >
        Document matched
      </div>
    </div>
  );
}

function RevealCard({ frame, fps, name, flag, timeline }) {
  const show = ease(frame, timeline.revealShow * fps, (timeline.revealShow + 0.65) * fps);
  const flagPop = ease(frame, timeline.flagPop * fps, (timeline.flagPop + 0.55) * fps);
  const pressed = ease(frame, timeline.pressStart * fps, timeline.pressEnd * fps);
  const added = frame >= timeline.addedAt * fps;
  const y = interpolate(show, [0, 1], [80, 0]);
  const scale = interpolate(show, [0, 1], [0.9, 1]);
  const flagScale = interpolate(flagPop, [0, 1], [0.7, 1]);
  const buttonY = interpolate(pressed, [0, 1], [0, 4]);
  const buttonBorder = interpolate(pressed, [0, 1], [7, 2]);

  return (
    <div
      style={{
        position: 'absolute',
        right: 126,
        top: 214,
        width: 340,
        minHeight: 454,
        borderRadius: 14,
        background: '#ffffff',
        border: `3px solid ${colors.border}`,
        borderBottom: `8px solid ${colors.border}`,
        transform: `translateY(${y}px) scale(${scale})`,
        opacity: show,
        zIndex: 7,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '42px 34px',
        boxSizing: 'border-box',
        boxShadow: '0 20px 50px rgba(26,26,46,0.18)',
      }}
    >
      <div style={{ color: colors.teal, fontSize: 17, fontWeight: 900, letterSpacing: 4, textTransform: 'uppercase' }}>
        New Country
      </div>
      <div
        style={{
          fontSize: 116,
          lineHeight: 1,
          marginTop: 26,
          transform: `scale(${flagScale})`,
          filter: 'drop-shadow(0 8px 18px rgba(0,0,0,0.12))',
        }}
      >
        {flag}
      </div>
      <div
        style={{
          fontSize: name.length > 10 ? 42 : 52,
          fontWeight: 900,
          color: colors.navy,
          marginTop: 22,
          textAlign: 'center',
          lineHeight: 1.12,
          width: '100%',
        }}
      >
        {name}
      </div>
      <div
        style={{
          marginTop: 16,
          borderRadius: 999,
          padding: '8px 18px',
          background: 'rgba(34,197,94,0.12)',
          color: '#16a34a',
          border: '2px solid rgba(34,197,94,0.24)',
          fontSize: 18,
          fontWeight: 900,
        }}
      >
        NEW
      </div>
      <div
        style={{
          marginTop: 24,
          width: '100%',
          height: 56,
          borderRadius: 14,
          background: added ? '#16a34a' : colors.teal,
          border: 'none',
          borderBottom: `${buttonBorder}px solid ${added ? '#15803d' : '#0f766e'}`,
          color: '#ffffff',
          fontSize: 21,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          transform: `translateY(${buttonY}px)`,
          boxShadow: added ? '0 14px 28px rgba(22,163,74,0.22)' : '0 14px 28px rgba(13,148,136,0.18)',
        }}
      >
        {added ? 'Added' : 'Claim'}
      </div>
    </div>
  );
}

function ApprovedStamp({ frame, fps, timeline = defaultCountryTimeline }) {
  const show = ease(frame, timeline.approvedShow * fps, (timeline.approvedShow + 0.45) * fps);
  const scale = interpolate(show, [0, 0.8, 1], [1.8, 0.9, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 154,
        left: 324,
        padding: '16px 28px',
        border: `7px solid ${colors.teal}`,
        borderRadius: 10,
        color: colors.teal,
        fontSize: 30,
        fontWeight: 900,
        letterSpacing: 3,
        textTransform: 'uppercase',
        transform: `rotate(7deg) scale(${scale})`,
        opacity: show,
        zIndex: 8,
      }}
    >
      Entry Approved
    </div>
  );
}

function PermitStamp({ frame, fps, accent, timeline }) {
  const stamp = ease(frame, timeline.stampStart * fps, (timeline.stampStart + 0.5) * fps);
  const impact = interpolate(stamp, [0, 0.78, 1], [2.2, 0.88, 1]);
  const opacity = interpolate(frame, [(timeline.stampStart - 0.1) * fps, (timeline.stampStart + 0.2) * fps, timeline.stampFadeOutStart * fps, timeline.stampFadeOutEnd * fps], [0, 1, 1, 0.26], clamp);

  return (
    <div
      style={{
        position: 'absolute',
        left: 156,
        top: 236,
        width: 290,
        height: 180,
        border: `9px double ${accent}`,
        borderRadius: 18,
        opacity,
        transform: `rotate(-10deg) scale(${impact})`,
        color: accent,
        zIndex: 6,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: 'column',
        textTransform: 'uppercase',
        fontWeight: 900,
      }}
    >
      <div style={{ fontSize: 22, letterSpacing: 4 }}>Special</div>
      <div style={{ fontSize: 48, lineHeight: 1.05 }}>Permit</div>
      <div style={{ fontSize: 19, letterSpacing: 5, marginTop: 8 }}>Issued</div>
    </div>
  );
}

function PermitColorStrip({ frame, fps, permitColors, timeline }) {
  const show = ease(frame, timeline.inkShow * fps, (timeline.inkShow + 0.5) * fps);
  const fill = ease(frame, timeline.inkFill * fps, timeline.inkFillEnd * fps);
  const opacity = interpolate(frame, [(timeline.inkShow - 0.1) * fps, (timeline.inkShow + 0.2) * fps, timeline.inkFadeStart * fps, timeline.inkFadeEnd * fps], [0, 1, 1, 0], clamp);
  const width = interpolate(fill, [0, 1], [0, 268]);

  return (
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
        opacity,
        transform: `translateY(${interpolate(show, [0, 1], [24, 0])}px)`,
        zIndex: 6,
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
        Permit Ink
      </div>
      <div
        style={{
          width: 268,
          height: 24,
          borderRadius: 999,
          overflow: 'hidden',
          border: '2px solid #e5e7eb',
        }}
      >
        <div style={{ width, height: '100%', display: 'flex' }}>
          {permitColors.map((color, index) => (
            <div
              key={`${color}-${index}`}
              style={{
                flex: 1,
                background: color,
                borderLeft: index === 0 ? 'none' : '2px solid #e5e7eb',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function PermitCodeScanner({ frame, fps, permitCode, accent, timeline }) {
  const show = ease(frame, timeline.codeShow * fps, (timeline.codeShow + 0.5) * fps);
  const opacity = interpolate(frame, [(timeline.codeShow - 0.1) * fps, (timeline.codeShow + 0.2) * fps, timeline.codeFadeStart * fps, timeline.codeFadeEnd * fps], [0, 1, 1, 0], clamp);
  const step = frame < timeline.codeFirst * fps ? '??' : frame < timeline.codeSecond * fps ? `${permitCode[0]}?` : permitCode;
  const glow = interpolate(frame, [(timeline.codeShow + 0.1) * fps, timeline.codeSecond * fps, (timeline.codeSecond + 0.6) * fps], [0.18, 0.5, 0.2], clamp);

  return (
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
        opacity,
        transform: `translateX(${interpolate(show, [0, 1], [34, 0])}px)`,
        zIndex: 6,
        boxShadow: `0 0 34px ${accent}${Math.round(glow * 255).toString(16).padStart(2, '0')}`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        padding: '22px 28px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          color: colors.muted,
          fontSize: 14,
          fontWeight: 900,
          letterSpacing: 3,
          textTransform: 'uppercase',
        }}
      >
        Permit Code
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
        {step}
      </div>
    </div>
  );
}

function PermitCardScan({ frame, fps, icon, clue, accent, timeline }) {
  const show = ease(frame, timeline.silhouetteShow * fps, (timeline.silhouetteShow + 0.6) * fps);
  const opacity = interpolate(frame, [(timeline.silhouetteShow - 0.15) * fps, (timeline.silhouetteShow + 0.23) * fps, timeline.silhouetteFadeStart * fps, timeline.silhouetteFadeEnd * fps], [0, 1, 1, 0], clamp);
  const scan = ease(frame, timeline.silhouetteScanStart * fps, timeline.silhouetteScanEnd * fps);

  return (
    <div
      style={{
        position: 'absolute',
        right: 142,
        bottom: 150,
        width: 250,
        height: 168,
        borderRadius: 18,
        background: '#ffffff',
        border: `4px dashed ${accent}`,
        opacity,
        transform: `rotate(-7deg) scale(${interpolate(show, [0, 1], [0.82, 1])})`,
        zIndex: 6,
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: `0 18px 40px ${accent}22`,
      }}
    >
      <div style={{ color: accent, fontSize: 58, fontWeight: 900, lineHeight: 1 }}>{icon}</div>
      <div
        style={{
          color: colors.navy,
          fontSize: 18,
          fontWeight: 900,
          marginTop: 14,
          textAlign: 'center',
        }}
      >
        {clue}
      </div>
      <div
        style={{
          position: 'absolute',
          left: interpolate(scan, [0, 1], [-30, 230]),
          top: 0,
          width: 42,
          height: 168,
          background: `linear-gradient(90deg, transparent, ${colors.tealLight}, transparent)`,
          filter: 'blur(4px)',
          opacity: interpolate(frame, [(timeline.silhouetteScanEnd - 0.1) * fps, timeline.silhouetteFadeEnd * fps], [1, 0], clamp),
        }}
      />
    </div>
  );
}

function WildcardRevealCard({ frame, fps, name, icon, accent, timeline }) {
  const show = ease(frame, timeline.revealShow * fps, (timeline.revealShow + 0.65) * fps);
  const iconPop = ease(frame, timeline.flagPop * fps, (timeline.flagPop + 0.55) * fps);
  const pressed = ease(frame, timeline.pressStart * fps, timeline.pressEnd * fps);
  const added = frame >= timeline.addedAt * fps;
  const y = interpolate(show, [0, 1], [80, 0]);
  const scale = interpolate(show, [0, 1], [0.9, 1]);
  const iconScale = interpolate(iconPop, [0, 1], [0.7, 1]);
  const buttonY = interpolate(pressed, [0, 1], [0, 4]);
  const buttonBorder = interpolate(pressed, [0, 1], [7, 2]);

  return (
    <div
      style={{
        position: 'absolute',
        right: 126,
        top: 214,
        width: 340,
        minHeight: 454,
        borderRadius: 14,
        background: '#ffffff',
        border: `3px solid ${colors.border}`,
        borderBottom: `8px solid ${colors.border}`,
        transform: `translateY(${y}px) scale(${scale})`,
        opacity: show,
        zIndex: 7,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '42px 34px',
        boxSizing: 'border-box',
        boxShadow: '0 20px 50px rgba(26,26,46,0.18)',
      }}
    >
      <div style={{ color: accent, fontSize: 17, fontWeight: 900, letterSpacing: 4, textTransform: 'uppercase' }}>
        Wildcard
      </div>
      <div
        style={{
          fontSize: 105,
          lineHeight: 1,
          marginTop: 30,
          color: accent,
          fontWeight: 900,
          transform: `scale(${iconScale})`,
          filter: `drop-shadow(0 8px 18px ${accent}33)`,
        }}
      >
        {icon}
      </div>
      <div style={{ fontSize: 42, fontWeight: 900, color: colors.navy, marginTop: 24, textAlign: 'center' }}>
        {name}
      </div>
      <div
        style={{
          marginTop: 16,
          borderRadius: 999,
          padding: '8px 18px',
          background: `${accent}18`,
          color: accent,
          border: `2px solid ${accent}3d`,
          fontSize: 18,
          fontWeight: 900,
        }}
      >
        QUIZ
      </div>
      <div
        style={{
          marginTop: 24,
          width: '100%',
          height: 56,
          borderRadius: 14,
          background: added ? '#16a34a' : colors.teal,
          border: 'none',
          borderBottom: `${buttonBorder}px solid ${added ? '#15803d' : '#0f766e'}`,
          color: '#ffffff',
          fontSize: 21,
          fontWeight: 900,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxSizing: 'border-box',
          transform: `translateY(${buttonY}px)`,
          boxShadow: added ? '0 14px 28px rgba(22,163,74,0.22)' : '0 14px 28px rgba(13,148,136,0.18)',
        }}
      >
        {added ? 'Added' : 'Claim'}
      </div>
    </div>
  );
}

function PermitApprovedStamp({ frame, fps, accent, timeline }) {
  const show = ease(frame, timeline.approvedShow * fps, (timeline.approvedShow + 0.45) * fps);
  const scale = interpolate(show, [0, 0.8, 1], [1.8, 0.9, 1]);

  return (
    <div
      style={{
        position: 'absolute',
        bottom: 154,
        left: 316,
        padding: '16px 28px',
        border: `7px solid ${accent}`,
        borderRadius: 10,
        color: accent,
        fontSize: 30,
        fontWeight: 900,
        letterSpacing: 3,
        textTransform: 'uppercase',
        transform: `rotate(7deg) scale(${scale})`,
        opacity: show,
        zIndex: 8,
      }}
    >
      Permit Added
    </div>
  );
}

function CountryWalkout({ config }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = config.longReveal ? longCountryTimeline : defaultCountryTimeline;
  const glow = interpolate(
    frame,
    [0, timeline.glowMiddleFrame, timeline.glowEndFrame],
    [0.22, 0.42, 0.24],
    clamp
  );

  return (
    <AbsoluteFill
      style={{
        fontFamily: 'Outfit, Arial, sans-serif',
        background: colors.navy,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 50% 42%, rgba(94,234,212,${glow}), transparent 46%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 68,
          left: 72,
        }}
      >
        <Img src={passportWordmark} style={{ width: 206, height: 'auto' }} />
      </div>
      <PassportPages frame={frame} fps={fps} />
      <PassportCover frame={frame} fps={fps} />
      <Scanner frame={frame} fps={fps} timeline={timeline} />
      <ContinentStamp frame={frame} fps={fps} continentCode={config.continentCode} timeline={timeline} />
      <FlagColorStrip frame={frame} fps={fps} flagColors={config.flagColors} timeline={timeline} />
      <CountryCodeScanner frame={frame} fps={fps} countryCode={config.countryCode} timeline={timeline} />
      <CountrySilhouette frame={frame} fps={fps} silhouettePath={config.silhouettePath} timeline={timeline} />
      <ExtraClueStamp frame={frame} fps={fps} clue={config.extraClue} timeline={timeline} />
      <TensionHold frame={frame} fps={fps} timeline={timeline} />
      <RevealCard frame={frame} fps={fps} name={config.name} flag={config.flag} timeline={timeline} />
      <ApprovedStamp frame={frame} fps={fps} timeline={timeline} />
    </AbsoluteFill>
  );
}

function WildcardWalkout({ config }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const timeline = longCountryTimeline;
  const glow = interpolate(
    frame,
    [0, timeline.glowMiddleFrame, timeline.glowEndFrame],
    [0.22, 0.42, 0.24],
    clamp
  );

  return (
    <AbsoluteFill
      style={{
        fontFamily: 'Outfit, Arial, sans-serif',
        background: colors.navy,
        overflow: 'hidden',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: `radial-gradient(circle at 50% 42%, ${config.accent}44, transparent 46%), radial-gradient(circle at 50% 42%, rgba(94,234,212,${glow}), transparent 50%)`,
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 68,
          left: 72,
        }}
      >
        <Img src={passportWordmark} style={{ width: 206, height: 'auto' }} />
      </div>
      <PassportPages frame={frame} fps={fps} />
      <PassportCover frame={frame} fps={fps} />
      <Scanner frame={frame} fps={fps} timeline={timeline} />
      <PermitStamp frame={frame} fps={fps} accent={config.accent} timeline={timeline} />
      <PermitColorStrip frame={frame} fps={fps} permitColors={config.colors} timeline={timeline} />
      <PermitCodeScanner frame={frame} fps={fps} permitCode={config.permitCode} accent={config.accent} timeline={timeline} />
      <PermitCardScan frame={frame} fps={fps} icon={config.icon} clue={config.clue} accent={config.accent} timeline={timeline} />
      <TensionHold frame={frame} fps={fps} timeline={timeline} />
      <WildcardRevealCard frame={frame} fps={fps} name={config.name} icon={config.icon} accent={config.accent} timeline={timeline} />
      <PermitApprovedStamp frame={frame} fps={fps} accent={config.accent} timeline={timeline} />
    </AbsoluteFill>
  );
}

export function FranceCountryWalkout() {
  return <CountryWalkout config={franceConfig} />;
}

export function UsaCountryWalkout() {
  return <CountryWalkout config={usaConfig} />;
}

export function JapanCountryWalkout() {
  return <CountryWalkout config={japanConfig} />;
}

export function SouthAfricaCountryWalkout() {
  return <CountryWalkout config={southAfricaConfig} />;
}

export function BrazilCountryWalkout() {
  return <CountryWalkout config={brazilConfig} />;
}

export function AustraliaCountryWalkout() {
  return <CountryWalkout config={australiaConfig} />;
}

export function AntarcticaCountryWalkout() {
  return <CountryWalkout config={antarcticaConfig} />;
}

export function FiftyFiftyWildcardWalkout() {
  return <WildcardWalkout config={wildcardConfigs.fiftyFifty} />;
}

export function RegionRevealWildcardWalkout() {
  return <WildcardWalkout config={wildcardConfigs.regionReveal} />;
}

export function TimeFreezeWildcardWalkout() {
  return <WildcardWalkout config={wildcardConfigs.timeFreeze} />;
}

export function SkipWildcardWalkout() {
  return <WildcardWalkout config={wildcardConfigs.skip} />;
}
