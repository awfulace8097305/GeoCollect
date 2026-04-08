import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import useGameStore, { countriesData } from '../store/gameStore';
import worldGeoJson from '../data/world.geojson?raw';

const parsedGeoJson = JSON.parse(worldGeoJson);

// Map geojson feature IDs → countries.json IDs
const GEOJSON_ID_MAP = {
  'guinea-bissau': 'guinea_bissau',
  'timor-leste': 'timor_leste',
  'n._cyprus': 'cyprus',
};

// Map countries.json IDs → geojson feature IDs (reverse + special cases)
const COUNTRY_TO_GEOJSON = {
  'guinea_bissau': 'guinea-bissau',
  'timor_leste': 'timor-leste',
};

// Countries too small to place on a blank map — excluded from map quiz
const EXCLUDED_SMALL_COUNTRIES = new Set([
  'barbados', 'saint_lucia', 'saint_vincent_and_the_grenadines', 'grenada',
  'antigua_and_barbuda', 'saint_kitts_and_nevis', 'dominica',
  'samoa', 'tonga', 'kiribati', 'micronesia', 'marshall_islands',
  'palau', 'nauru', 'tuvalu',
  'mauritius', 'comoros', 'seychelles', 'maldives',
  'andorra', 'monaco', 'san_marino', 'vatican_city', 'liechtenstein', 'malta',
  'bahrain', 'singapore', 'trinidad_and_tobago',
  'cape_verde', 'sao_tome_and_principe',
]);

const REGION_TO_CONTINENT = {
  'Southern Africa': 'Africa', 'East Africa': 'Africa', 'Central Africa': 'Africa',
  'West Africa': 'Africa', 'Northern Africa': 'Africa',
  'Western Europe': 'Europe', 'Northern Europe': 'Europe', 'Central Europe': 'Europe',
  'Southern Europe': 'Europe', 'Eastern Europe': 'Europe',
  'Middle East': 'Asia', 'Central Asia': 'Asia', 'South Asia': 'Asia',
  'Southeast Asia': 'Asia', 'East Asia': 'Asia', 'Russia & Caucasus': 'Asia',
  'North & Central America': 'North America', 'Caribbean': 'North America',
  'South America': 'South America',
  'Oceania': 'Oceania',
};

const CONTINENTS = [
  { id: 'Africa', icon: '🌍', count: 49 },
  { id: 'Europe', icon: '🏰', count: 37 },
  { id: 'Asia', icon: '⛩️', count: 46 },
  { id: 'North America', icon: '🗽', count: 16 },
  { id: 'South America', icon: '🌎', count: 12 },
  { id: 'Oceania', icon: '🏝️', count: 6 },
];

// Time per continent (seconds)
const TIME_PER_CONTINENT = {
  'Africa': 270, 'Europe': 215, 'Asia': 250,
  'North America': 120, 'South America': 90, 'Oceania': 90,
};

// Russia appears in Asia only (its European part distorts the Europe quiz map)
// Georgia, Armenia, Azerbaijan are in Asia via "Russia & Caucasus" region
const EXTRA_CONTINENT_COUNTRIES = {
  'Asia': new Set(['russia']),
};

function getCountriesForContinent(continent) {
  const extra = EXTRA_CONTINENT_COUNTRIES[continent];
  const base = countriesData.countries.filter(c =>
    REGION_TO_CONTINENT[c.region] === continent
    && !EXCLUDED_SMALL_COUNTRIES.has(c.id)
  );
  // Add extra countries (e.g. Russia in Europe)
  if (extra) {
    extra.forEach(id => {
      if (!base.find(c => c.id === id)) {
        const country = countriesData.countries.find(c => c.id === id);
        if (country && !EXCLUDED_SMALL_COUNTRIES.has(id)) base.push(country);
      }
    });
  }
  return base;
}

/** Helper: average longitude of a polygon ring */
function avgLon(ring) {
  return ring.reduce((s, p) => s + p[0], 0) / ring.length;
}
function avgLat(ring) {
  return ring.reduce((s, p) => s + p[1], 0) / ring.length;
}

/** Filter a feature's polygons — only applied to specific countries that need it */
function filterPolygons(feature, keepFn) {
  const geom = feature.geometry;
  if (geom.type !== 'MultiPolygon') return feature;
  const filtered = geom.coordinates.filter(poly => keepFn(poly[0]));
  if (filtered.length === 0) return null;
  return { ...feature, geometry: { type: 'MultiPolygon', coordinates: filtered } };
}

function getFeaturesForContinent(continent) {
  const countryIds = new Set(getCountriesForContinent(continent).map(c => c.id));
  const geoIds = new Set();
  countryIds.forEach(id => {
    const geoId = COUNTRY_TO_GEOJSON[id] || id;
    geoIds.add(geoId);
    geoIds.add(id);
  });

  const features = [];
  for (const f of parsedGeoJson.features) {
    const mappedId = GEOJSON_ID_MAP[f.id] || f.id;
    if (!(countryIds.has(mappedId) || geoIds.has(f.id))) continue;

    let feat = f;

    // --- Per-country polygon filters (only where needed) ---
    if (f.id === 'russia' && continent === 'Europe') {
      // Russia in Europe: keep mainland west of Urals (~60E), exclude tiny Arctic islands > 50E
      feat = filterPolygons(f, ring => {
        const al = avgLon(ring);
        return al > -30 && al < 60;
      });
    } else if (f.id === 'russia' && continent === 'Asia') {
      // Russia in Asia: keep everything east of ~40E
      feat = filterPolygons(f, ring => avgLon(ring) >= 40);
    } else if (f.id === 'denmark') {
      // Denmark: exclude Greenland (avg lon < -10)
      feat = filterPolygons(f, ring => avgLon(ring) > -10);
    } else if (f.id === 'france' && continent === 'Europe') {
      // France: keep only mainland (roughly -5 to 10E, 42-51N)
      feat = filterPolygons(f, ring => {
        const al = avgLon(ring), at = avgLat(ring);
        return al > -6 && al < 12 && at > 40 && at < 52;
      });
    } else if (f.id === 'netherlands' && continent === 'Europe') {
      // Netherlands: exclude Caribbean islands
      feat = filterPolygons(f, ring => avgLon(ring) > -1);
    } else if (f.id === 'spain' && continent === 'Europe') {
      // Spain: exclude Canary Islands (far south-west)
      feat = filterPolygons(f, ring => avgLat(ring) > 35);
    } else if (f.id === 'united_states' && continent === 'North America') {
      // US: exclude Hawaii and far Aleutian islands (lon < -175)
      feat = filterPolygons(f, ring => {
        const al = avgLon(ring), at = avgLat(ring);
        if (al < -175) return false; // far Aleutians
        if (al < -150 && at < 30) return false; // Hawaii
        return true;
      });
    } else if (f.id === 'ecuador' && continent === 'South America') {
      // Ecuador: exclude Galapagos (lon < -85)
      feat = filterPolygons(f, ring => avgLon(ring) > -85);
    } else if (f.id === 'norway' && continent === 'Europe') {
      // Norway: exclude Svalbard (lat > 74) and Jan Mayen
      feat = filterPolygons(f, ring => avgLat(ring) < 73);
    }

    if (feat) features.push(feat);
  }
  return features;
}


export default function MapQuizView({ onBack }) {
  const [continent, setContinent] = useState(null);
  const [gameState, setGameState] = useState(null);

  if (!continent) {
    return (
      <div className="quiz-view">
        <div className="quiz-card quiz-select-screen">
          <div className="quiz-country-flag">🗺️</div>
          <div className="quiz-question">Pick a Continent</div>
          <div className="quiz-select-group">
            <div className="quiz-select-options" style={{ flexWrap: 'wrap' }}>
              {CONTINENTS.map(c => (
                <button
                  key={c.id}
                  className="quiz-select-btn"
                  onClick={() => setContinent(c.id)}
                  style={{ minWidth: '140px' }}
                >
                  {c.icon} {c.id} ({c.count})
                </button>
              ))}
            </div>
          </div>
          <button className="btn-secondary" onClick={onBack} style={{ marginTop: '16px' }}>
            ← Back
          </button>
        </div>
      </div>
    );
  }

  if (!gameState) {
    return <MapGame
      continent={continent}
      onFinish={(result) => setGameState(result)}
      onBack={() => setContinent(null)}
    />;
  }

  // Game over screen
  const won = gameState.won;
  return (
    <div className="quiz-view">
      <div className="game-over" style={{ animation: 'slideUp 0.4s ease' }}>
        <div className="game-over-title">{won ? 'You Mapped It!' : 'Game Over!'}</div>
        <div className="game-over-score">
          {gameState.placed}/{gameState.total}
        </div>
        <div className="game-over-detail">
          {won
            ? `You mapped all of ${continent}!`
            : gameState.strikes >= 3
              ? `3 strikes — you placed ${gameState.placed} of ${gameState.total} countries`
              : `Time's up — you placed ${gameState.placed} of ${gameState.total} countries`
          }
        </div>
        {won && (
          <div className="game-over-rewards">
            <div className="reward-badge coins">🪙 +350</div>
            <div className="reward-badge lp">⭐ +2000 LP</div>
            <div className="reward-badge credits">🎫 +1000 Credits</div>
          </div>
        )}
        <div className="game-over-btns">
          <button className="btn-primary" onClick={() => { setGameState(null); }}>
            Play Again
          </button>
          <button className="btn-secondary" onClick={() => { setGameState(null); setContinent(null); }}>
            Pick Continent
          </button>
          <button className="btn-secondary" onClick={onBack}>
            Back to Quiz
          </button>
        </div>
      </div>
    </div>
  );
}

function MapGame({ continent, onFinish, onBack }) {
  const store = useGameStore();
  const svgRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [currentCountry, setCurrentCountry] = useState(null);
  const [placed, setPlaced] = useState(new Set());
  const [strikes, setStrikes] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [timeLeft, setTimeLeft] = useState(TIME_PER_CONTINENT[continent]);
  const [gameOver, setGameOver] = useState(false);
  const timerRef = useRef(null);
  const feedbackTimerRef = useRef(null);

  const continentFeatures = useMemo(() => getFeaturesForContinent(continent), [continent]);
  const continentCountries = useMemo(() => getCountriesForContinent(continent), [continent]);
  const totalCountries = continentCountries.length;

  const countryById = useMemo(() => {
    const map = {};
    continentCountries.forEach(c => { map[c.id] = c; });
    return map;
  }, [continentCountries]);

  // Initialize queue
  useEffect(() => {
    const ids = continentCountries.map(c => c.id);
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    setQueue(ids);
    setCurrentCountry(ids[0]);
    setPlaced(new Set());
    setStrikes(0);
    setFeedback(null);
    setGameOver(false);
    setTimeLeft(TIME_PER_CONTINENT[continent]);
  }, [continent]);

  // Timer
  useEffect(() => {
    if (gameOver || !currentCountry) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0.1) {
          clearInterval(timerRef.current);
          return 0;
        }
        return prev - 0.1;
      });
    }, 100);
    return () => clearInterval(timerRef.current);
  }, [gameOver, currentCountry]);

  // Check time up
  useEffect(() => {
    if (timeLeft <= 0 && !gameOver) {
      setGameOver(true);
      onFinish({ won: false, placed: placed.size, total: totalCountries, strikes });
    }
  }, [timeLeft, gameOver]);

  // D3 projection — fit to features, using fitWidth so map fills horizontally
  const { projection, pathGen, width, height } = useMemo(() => {
    const w = 900;
    const collection = { type: 'FeatureCollection', features: continentFeatures };
    // First fitWidth, then measure the actual height needed
    const proj = d3.geoNaturalEarth1().fitWidth(w - 20, collection);
    const pathTemp = d3.geoPath(proj);
    const bounds = pathTemp.bounds(collection);
    const actualH = Math.ceil(bounds[1][1] - bounds[0][1]) + 20;
    const h = Math.max(300, Math.min(600, actualH));
    // Re-fit to final size
    const finalProj = d3.geoNaturalEarth1().fitSize([w - 20, h - 20], collection);
    const [tx, ty] = finalProj.translate();
    finalProj.translate([tx + 10, ty + 10]);
    return { projection: finalProj, pathGen: d3.geoPath(finalProj), width: w, height: h };
  }, [continentFeatures]);

  const handleClick = useCallback((e) => {
    if (gameOver || !currentCountry || feedback) return;

    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    // Account for SVG preserveAspectRatio (xMidYMid meet) — the content
    // is uniformly scaled and centered within the SVG element
    const svgAspect = width / height;
    const elemAspect = rect.width / rect.height;
    let renderW, renderH, offsetX, offsetY;
    if (elemAspect > svgAspect) {
      // Element is wider than viewBox — content is centered horizontally
      renderH = rect.height;
      renderW = rect.height * svgAspect;
      offsetX = (rect.width - renderW) / 2;
      offsetY = 0;
    } else {
      // Element is taller than viewBox — content is centered vertically
      renderW = rect.width;
      renderH = rect.width / svgAspect;
      offsetX = 0;
      offsetY = (rect.height - renderH) / 2;
    }
    const x = ((e.clientX - rect.left - offsetX) / renderW) * width;
    const y = ((e.clientY - rect.top - offsetY) / renderH) * height;

    const coords = projection.invert([x, y]);
    if (!coords) return;

    // Find which country polygon was clicked — prefer smallest area (most specific match)
    let clickedId = null;
    let smallestArea = Infinity;
    for (const feat of continentFeatures) {
      if (d3.geoContains(feat, coords)) {
        const area = d3.geoArea(feat);
        if (area < smallestArea) {
          smallestArea = area;
          clickedId = GEOJSON_ID_MAP[feat.id] || feat.id;
        }
      }
    }

    const isCorrect = clickedId === currentCountry;

    if (isCorrect) {
      const newPlaced = new Set(placed);
      newPlaced.add(currentCountry);
      setPlaced(newPlaced);

      const newQueue = queue.filter(id => id !== currentCountry);
      setQueue(newQueue);

      setFeedback({ correct: true, countryId: currentCountry, name: countryById[currentCountry]?.name });

      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);
        if (newQueue.length === 0) {
          setGameOver(true);
          store.earnCoins(350);
          store.addLevelPoints(2000);
          useGameStore.setState({ geopassCredits: store.geopassCredits + 1000 });
          store.autoUnlockGeopassTiers();
          onFinish({ won: true, placed: newPlaced.size, total: totalCountries, strikes });
        } else {
          setCurrentCountry(newQueue[0]);
        }
      }, 800);
    } else {
      const newStrikes = strikes + 1;
      setStrikes(newStrikes);

      setFeedback({ correct: false, countryId: currentCountry, name: countryById[currentCountry]?.name });

      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = setTimeout(() => {
        setFeedback(null);

        if (newStrikes >= 3) {
          setGameOver(true);
          onFinish({ won: false, placed: placed.size, total: totalCountries, strikes: newStrikes });
          return;
        }

        const remaining = queue.filter(id => id !== currentCountry);
        const insertIdx = Math.floor(Math.random() * remaining.length) + 1;
        remaining.splice(Math.min(insertIdx, remaining.length), 0, currentCountry);
        setQueue(remaining);
        setCurrentCountry(remaining[0]);
      }, 1500);
    }
  }, [gameOver, currentCountry, feedback, placed, queue, strikes, projection, continentFeatures, countryById, totalCountries, store, width, height]);

  const timerPercent = (timeLeft / TIME_PER_CONTINENT[continent]) * 100;
  const timerColor = timerPercent > 50 ? 'green' : timerPercent > 25 ? 'yellow' : 'red';
  const currentInfo = currentCountry ? countryById[currentCountry] : null;

  return (
    <div className="quiz-view">
      {/* Status bar */}
      <div className="quiz-score-bar">
        <div className="quiz-score">
          Placed: <span>{placed.size}/{totalCountries}</span>
        </div>
        <div className="quiz-streak">
          {'❌'.repeat(strikes)}{'⬜'.repeat(3 - strikes)}
        </div>
        <div className="quiz-score">
          ⏱️ {Math.ceil(timeLeft)}s
        </div>
      </div>

      <div className="map-quiz-card" style={{ animation: 'slideUp 0.3s ease' }}>
        {/* Timer bar */}
        <div className="quiz-timer-bar">
          <div className={`quiz-timer-fill ${timerColor}`} style={{ width: `${timerPercent}%` }} />
        </div>

        {/* Current country prompt */}
        {currentInfo && (
          <div className="map-quiz-prompt">
            <span className="map-quiz-flag">{currentInfo.flag}</span>
            <span className="map-quiz-name">Place: {currentInfo.name}</span>
          </div>
        )}

        {/* Feedback */}
        {feedback && (
          <div className={`map-quiz-feedback ${feedback.correct ? 'correct' : 'wrong'}`}>
            {feedback.correct ? '✓ Correct!' : `✗ Wrong! — ${feedback.name} is highlighted`}
          </div>
        )}

        {/* SVG Map */}
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          className="map-quiz-svg"
          onClick={handleClick}
        >
          {/* Polygon countries */}
          {continentFeatures.map(feat => {
            const id = GEOJSON_ID_MAP[feat.id] || feat.id;
            const isPlaced = placed.has(id);
            const isHighlighted = feedback && feedback.countryId === id;
            const isFeedbackCorrect = feedback?.correct;

            let fill = 'transparent';
            if (isPlaced && !isHighlighted) fill = 'rgba(56, 189, 248, 0.3)';
            if (isHighlighted && isFeedbackCorrect) fill = 'rgba(34, 197, 94, 0.5)';
            if (isHighlighted && !isFeedbackCorrect) fill = 'rgba(239, 68, 68, 0.5)';

            return (
              <path
                key={feat.id}
                d={pathGen(feat)}
                fill={fill}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth={0.5}
                style={{ cursor: gameOver || feedback ? 'default' : 'crosshair' }}
              />
            );
          })}

        </svg>
      </div>
    </div>
  );
}
