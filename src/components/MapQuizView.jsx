import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import * as d3 from 'd3';
import { bboxClip, flatten, union } from '@turf/turf';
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

const MAP_DIFFICULTIES = [
  { id: 'easy', label: 'Easy', timeMultiplier: 1, rewardMultiplier: 0.75, color: '#22c55e' },
  { id: 'normal', label: 'Normal', timeMultiplier: 0.8, rewardMultiplier: 1, color: '#eab308' },
  { id: 'hard', label: 'Hard', timeMultiplier: 0.65, rewardMultiplier: 1.35, color: '#ef4444' },
];

// Time per continent (seconds)
const TIME_PER_CONTINENT = {
  'Africa': 270, 'Europe': 215, 'Asia': 250,
  'North America': 120, 'South America': 90, 'Oceania': 90,
};

const BASE_REWARDS_BY_CONTINENT = {
  'Africa': { coins: 160, lp: 900, credits: 450 },
  'Europe': { coins: 130, lp: 750, credits: 380 },
  'Asia': { coins: 170, lp: 1000, credits: 500 },
  'North America': { coins: 90, lp: 500, credits: 250 },
  'South America': { coins: 75, lp: 420, credits: 210 },
  'Oceania': { coins: 60, lp: 320, credits: 160 },
};

const EXTRA_CONTINENT_COUNTRIES = {
  'Europe': new Set(['russia']),
  'Asia': new Set(['russia']),
};

// Re-center antimeridian-heavy continents so island chains stay together
const CONTINENT_ROTATION = {
  'North America': [140, 0],
  'Asia': [-105, 0],
  'Oceania': [-180, 0],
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
  if (!ring || !Array.isArray(ring) || ring.length === 0) return 0;
  return ring.reduce((s, p) => s + (p[0] || 0), 0) / ring.length;
}
function avgLat(ring) {
  if (!ring || !Array.isArray(ring) || ring.length === 0) return 0;
  return ring.reduce((s, p) => s + (p[1] || 0), 0) / ring.length;
}

function lonSpan(ring) {
  if (!ring || !Array.isArray(ring)) return 0;
  let minLon = Infinity;
  let maxLon = -Infinity;
  for (const p of ring) {
    if (!Array.isArray(p)) continue;
    const lon = p[0];
    if (lon < minLon) minLon = lon;
    if (lon > maxLon) maxLon = lon;
  }
  return maxLon - minLon;
}

/** Filter a feature's polygons — only applied to specific countries that need it */
function filterPolygons(feature, keepFn) {
  const geom = feature.geometry;
  if (geom.type === 'MultiPolygon') {
    const filtered = geom.coordinates.filter(poly => {
      const ring = poly[0];
      return Array.isArray(ring) && keepFn(ring);
    });
    if (filtered.length === 0) return null;
    return { ...feature, geometry: { type: 'MultiPolygon', coordinates: filtered } };
  }
  if (geom.type === 'Polygon') {
    const ring = geom.coordinates[0];
    if (!Array.isArray(ring) || !keepFn(ring)) return null;
    return feature;
  }
  return feature;
}

function clipFeatureToBBox(feature, bbox) {
  const clipped = bboxClip(feature, bbox);
  const coords = clipped?.geometry?.coordinates;
  if (!coords || coords.length === 0) return null;
  if (clipped.geometry.type === 'MultiPolygon' && coords.every(poly => poly.length === 0)) return null;
  return {
    ...clipped,
    id: feature.id,
    properties: feature.properties,
  };
}

function mapCoordsDeep(coords, mapper) {
  if (typeof coords[0] === 'number') {
    return mapper(coords);
  }
  return coords.map((entry) => mapCoordsDeep(entry, mapper));
}

function normalizeFeatureLongitudes(feature) {
  return {
    ...feature,
    geometry: {
      ...feature.geometry,
      coordinates: mapCoordsDeep(feature.geometry.coordinates, ([lon, lat]) => [lon < 0 ? lon + 360 : lon, lat]),
    },
  };
}

function denormalizeFeatureLongitudes(feature) {
  return {
    ...feature,
    geometry: {
      ...feature.geometry,
      coordinates: mapCoordsDeep(feature.geometry.coordinates, ([lon, lat]) => [lon > 180 ? lon - 360 : lon, lat]),
    },
  };
}

function mergeFeaturePolygons(feature) {
  try {
    const merged = union(flatten(feature));
    return merged ? { ...merged, id: feature.id, properties: feature.properties } : feature;
  } catch {
    return feature;
  }
}

function getMapModeConfig(continent, difficulty) {
  const baseTime = TIME_PER_CONTINENT[continent] || 120;
  const baseRewards = BASE_REWARDS_BY_CONTINENT[continent] || { coins: 100, lp: 600, credits: 300 };
  const diff = MAP_DIFFICULTIES.find(d => d.id === difficulty) || MAP_DIFFICULTIES[1];
  return {
    seconds: Math.max(30, Math.round(baseTime * diff.timeMultiplier)),
    rewards: {
      coins: Math.round(baseRewards.coins * diff.rewardMultiplier),
      lp: Math.round(baseRewards.lp * diff.rewardMultiplier),
      credits: Math.round(baseRewards.credits * diff.rewardMultiplier),
    },
  };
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
    if (f.id === 'cyprus_un_buffer_zone' || f.id === 'akrotiri' || f.id === 'dhekelia' || f.id === 'n._cyprus') {
      continue;
    }
    const mappedId = GEOJSON_ID_MAP[f.id] || f.id;
    if (!(countryIds.has(mappedId) || geoIds.has(f.id))) continue;

    let feat = f;

    // --- Per-country polygon filters (only where needed) ---
    if (f.id === 'russia' && continent === 'Europe') {
      // Russia in Europe: clip normalized mainland west of the Urals so it stays in Europe only
      const normalized = normalizeFeatureLongitudes(f);
      const clipped = clipFeatureToBBox(normalized, [0, 41, 60, 90]);
      feat = clipped ? denormalizeFeatureLongitudes(clipped) : null;
    } else if (f.id === 'russia' && continent === 'Asia') {
      // Russia in Asia: clip normalized mainland east of the Urals and keep it out of Europe
      const normalized = normalizeFeatureLongitudes(f);
      const clipped = clipFeatureToBBox(normalized, [60, 35, 190, 90]);
      feat = clipped ? denormalizeFeatureLongitudes(clipped) : null;
      if (feat) {
        feat = filterPolygons(feat, ring => lonSpan(ring) < 180 && avgLon(ring) > 40);
      }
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
    } else if (f.id === 'united_kingdom' && continent === 'Europe') {
      // UK: keep the British Isles, not South Atlantic territories
      feat = filterPolygons(f, ring => avgLat(ring) > 48 && avgLon(ring) > -15);
    } else if (f.id === 'united_states' && continent === 'North America') {
      // US: exclude Hawaii and the long Aleutian tail that stretches the map to the edge
      feat = filterPolygons(f, ring => {
        const al = avgLon(ring), at = avgLat(ring);
        if (al < -170) return false; // far Aleutians
        if (al > 160) return false; // antimeridian-wrapped Aleutian duplicates
        if (lonSpan(ring) >= 180) return false; // wrapped polygons
        if (al < -150 && at < 30) return false; // Hawaii
        return true;
      });
    } else if (f.id === 'canada' && continent === 'North America') {
      // Canada: drop far-west Arctic islands that pull the fitted map leftward
      feat = filterPolygons(f, ring => avgLon(ring) > -150);
    } else if (f.id === 'ecuador' && continent === 'South America') {
      // Ecuador: exclude Galapagos (lon < -85)
      feat = filterPolygons(f, ring => avgLon(ring) > -85);
    } else if (f.id === 'norway' && continent === 'Europe') {
      // Norway: exclude Svalbard/Jan Mayen and the far-south Bouvet outlier
      feat = filterPolygons(f, ring => {
        const at = avgLat(ring);
        return at > 55 && at < 73;
      });
    } else if (f.id === 'australia' && continent === 'Oceania') {
      // Australia: exclude far-south Heard/McDonald outliers
      feat = filterPolygons(f, ring => avgLat(ring) > -50);
    } else if (f.id === 'fiji' && continent === 'Oceania') {
      // Fiji: drop antimeridian-wrapped slivers that explode the fitted bounds
      feat = filterPolygons(f, ring => lonSpan(ring) < 180);
    } else if (f.id === 'new_zealand' && continent === 'Oceania') {
      // New Zealand: keep the main islands and nearby southern islands, not Tokelau-type outliers
      feat = filterPolygons(f, ring => avgLat(ring) < -25 && lonSpan(ring) < 180);
    }

    if (feat) features.push(feat);
  }

  // Merge Cyprus buffer zone (and N. Cyprus if present) into Cyprus so the full island renders as one
  if (countryIds.has('cyprus')) {
    const cyprusIdx = features.findIndex(f => f.id === 'cyprus');
    if (cyprusIdx >= 0) {
      const cyprus = features[cyprusIdx];
      const cyprusCoords = cyprus.geometry.type === 'MultiPolygon' ? [...cyprus.geometry.coordinates] : [cyprus.geometry.coordinates];
      // Merge any Cyprus-related features from the GeoJSON
      for (const f of parsedGeoJson.features) {
        if (f.id === 'n._cyprus' || f.id === 'cyprus_un_buffer_zone') {
          const extra = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
          cyprusCoords.push(...extra);
        }
      }
      features[cyprusIdx] = {
        ...cyprus,
        geometry: { type: 'MultiPolygon', coordinates: cyprusCoords }
      };
    }
  }

  return features;
}


export default function MapQuizView({ onBack }) {
  const [continent, setContinent] = useState(null);
  const [difficultyChoice, setDifficultyChoice] = useState(null);
  const [difficulty, setDifficulty] = useState(null);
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
                  onClick={() => {
                    setContinent(c.id);
                    setDifficultyChoice(null);
                  }}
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

  if (!difficulty) {
    const selectedContinent = continent;
    return (
      <div className="quiz-view">
        <div className="quiz-card quiz-select-screen">
          <div className="quiz-country-flag">🎯</div>
          <div className="quiz-question">{selectedContinent} Difficulty</div>
          <div className="quiz-select-group">
            <div className="quiz-select-label">Time Pressure</div>
            <div className="quiz-select-options">
              {MAP_DIFFICULTIES.map(d => {
                const cfg = getMapModeConfig(selectedContinent, d.id);
                return (
                  <button
                    key={d.id}
                    className={`quiz-select-btn ${difficultyChoice === d.id ? 'selected' : ''}`}
                    onClick={() => setDifficultyChoice(d.id)}
                    style={{ minWidth: '170px' }}
                  >
                    {d.label} • {cfg.seconds}s
                  </button>
                );
              })}
            </div>
          </div>
          {difficultyChoice && (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '8px' }}>
              Win reward: 🪙 {getMapModeConfig(selectedContinent, difficultyChoice).rewards.coins}
              {' '}• ⭐ {getMapModeConfig(selectedContinent, difficultyChoice).rewards.lp}
              {' '}• 🎫 {getMapModeConfig(selectedContinent, difficultyChoice).rewards.credits}
            </p>
          )}
          <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
            <button className="btn-secondary" onClick={() => { setContinent(null); setDifficultyChoice(null); }}>
              ← Back
            </button>
            <button
              className="btn-primary"
              onClick={() => difficultyChoice && setDifficulty(difficultyChoice)}
              disabled={!difficultyChoice}
              style={{ flex: 1 }}
            >
              Start Challenge
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!gameState) {
    return <MapGame
      continent={continent}
      difficulty={difficulty}
      onFinish={(result) => setGameState(result)}
      onBack={() => setDifficulty(null)}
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
            <div className="reward-badge coins">🪙 +{gameState.earnedCoins}</div>
            <div className="reward-badge lp">⭐ +{gameState.earnedLP}</div>
            <div className="reward-badge credits">🎫 +{gameState.earnedCredits}</div>
          </div>
        )}
        <div className="game-over-btns">
          <button className="btn-primary" onClick={() => { setGameState(null); }}>
            Play Again
          </button>
          <button className="btn-secondary" onClick={() => { setGameState(null); setDifficulty(null); setDifficultyChoice(null); }}>
            Pick Difficulty
          </button>
          <button className="btn-secondary" onClick={() => { setGameState(null); setDifficulty(null); setDifficultyChoice(null); setContinent(null); }}>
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

function MapGame({ continent, difficulty, onFinish, onBack }) {
  const store = useGameStore();
  const svgRef = useRef(null);
  const [queue, setQueue] = useState([]);
  const [currentCountry, setCurrentCountry] = useState(null);
  const [placed, setPlaced] = useState(new Set());
  const [strikes, setStrikes] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const mapConfig = useMemo(() => getMapModeConfig(continent, difficulty), [continent, difficulty]);
  const [timeLeft, setTimeLeft] = useState(mapConfig.seconds);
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
    setTimeLeft(mapConfig.seconds);
  }, [continent, mapConfig.seconds, continentCountries]);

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
    const h = 560;
    const collection = { type: 'FeatureCollection', features: continentFeatures };
    const rotation = CONTINENT_ROTATION[continent] || [0, 0];
    const finalProj = d3.geoNaturalEarth1()
      .rotate(rotation)
      .fitExtent([[16, 16], [w - 16, h - 16]], collection);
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
          store.earnCoins(mapConfig.rewards.coins);
          store.addLevelPoints(mapConfig.rewards.lp);
          useGameStore.setState({ geopassCredits: useGameStore.getState().geopassCredits + mapConfig.rewards.credits });
          store.autoUnlockGeopassTiers();
          onFinish({
            won: true,
            placed: newPlaced.size,
            total: totalCountries,
            strikes,
            difficulty,
            earnedCoins: mapConfig.rewards.coins,
            earnedLP: mapConfig.rewards.lp,
            earnedCredits: mapConfig.rewards.credits,
          });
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

  const timerPercent = (timeLeft / mapConfig.seconds) * 100;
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
        <div className="map-quiz-timer-shell">
          <div className="map-quiz-timer-meta">
            <span>{difficulty[0].toUpperCase() + difficulty.slice(1)}</span>
            <span>{Math.ceil(timeLeft)}s</span>
          </div>
          <div className="map-quiz-timer-bar">
            <div className={`quiz-timer-fill ${timerColor}`} style={{ width: `${timerPercent}%` }} />
          </div>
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
          {continentFeatures.map((feat, idx) => {
            const id = GEOJSON_ID_MAP[feat.id] || feat.id;
            const isPlaced = placed.has(id);
            const isHighlighted = feedback && feedback.countryId === id;
            const isFeedbackCorrect = feedback?.correct;
            const isCyprus = id === 'cyprus';

            let fill = 'transparent';
            if (isPlaced && !isHighlighted) fill = 'rgba(56, 189, 248, 0.3)';
            if (isHighlighted && isFeedbackCorrect) fill = 'rgba(34, 197, 94, 0.5)';
            if (isHighlighted && !isFeedbackCorrect) fill = 'rgba(239, 68, 68, 0.5)';
            if (isCyprus && !isPlaced && !isHighlighted) fill = 'rgba(255,255,255,0.06)';

            return (
              <path
                key={`${feat.id}-${idx}`}
                d={pathGen(feat)}
                fill={fill}
                stroke={id === 'ukraine' ? 'transparent' : isCyprus ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.25)'}
                strokeWidth={id === 'ukraine' ? 0 : isCyprus ? 0.85 : 0.5}
                style={{ cursor: gameOver || feedback ? 'default' : 'crosshair' }}
              />
            );
          })}

        </svg>
      </div>
    </div>
  );
}
