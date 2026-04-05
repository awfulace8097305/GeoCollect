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
  'sao_tomé_and_principe': 'sao_tome_and_principe',
};

// Countries too small to place on a blank map — excluded from map quiz
const EXCLUDED_SMALL_COUNTRIES = new Set([
  'barbados', 'saint_lucia', 'saint_vincent_and_the_grenadines', 'grenada',
  'antigua_and_barbuda', 'saint_kitts_and_nevis', 'dominica',
  'samoa', 'tonga', 'kiribati', 'micronesia', 'marshall_islands',
  'palau', 'nauru', 'tuvalu',
  'mauritius', 'comoros', 'seychelles', 'maldives',
  'andorra', 'monaco', 'san_marino', 'vatican_city', 'liechtenstein', 'malta',
  'bahrain', 'singapore',
  'cape_verde', 'sao_tomé_and_principe',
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
  { id: 'Asia', icon: '⛩️', count: 44 },
  { id: 'North America', icon: '🗽', count: 16 },
  { id: 'South America', icon: '🌎', count: 12 },
  { id: 'Oceania', icon: '🏝️', count: 6 },
];

// Time per continent (seconds)
const TIME_PER_CONTINENT = {
  'Africa': 270, 'Europe': 215, 'Asia': 240,
  'North America': 120, 'South America': 90, 'Oceania': 90,
};

// Russia spans Europe/Asia and distorts the map — exclude from Asia quiz
const EXCLUDED_FROM_CONTINENT = { 'Asia': new Set(['russia']) };

function getCountriesForContinent(continent) {
  const excluded = EXCLUDED_FROM_CONTINENT[continent];
  return countriesData.countries.filter(c =>
    REGION_TO_CONTINENT[c.region] === continent
    && !(excluded && excluded.has(c.id))
    && !EXCLUDED_SMALL_COUNTRIES.has(c.id)
  );
}

function getFeaturesForContinent(continent) {
  const countryIds = new Set(getCountriesForContinent(continent).map(c => c.id));
  // Also include reverse-mapped IDs
  const geoIds = new Set();
  countryIds.forEach(id => {
    const geoId = COUNTRY_TO_GEOJSON[id] || id;
    geoIds.add(geoId);
    geoIds.add(id);
  });
  return parsedGeoJson.features.filter(f => {
    const mappedId = GEOJSON_ID_MAP[f.id] || f.id;
    return countryIds.has(mappedId) || geoIds.has(f.id);
  });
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

  // D3 projection
  const { projection, pathGen, width, height } = useMemo(() => {
    const w = 600, h = 500;
    const collection = { type: 'FeatureCollection', features: continentFeatures };
    const proj = d3.geoMercator().fitSize([w - 40, h - 40], collection);
    const [tx, ty] = proj.translate();
    proj.translate([tx + 20, ty + 20]);
    return { projection: proj, pathGen: d3.geoPath(proj), width: w, height: h };
  }, [continentFeatures]);

  const handleClick = useCallback((e) => {
    if (gameOver || !currentCountry || feedback) return;

    const svg = svgRef.current;
    const rect = svg.getBoundingClientRect();
    const scaleX = width / rect.width;
    const scaleY = height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const coords = projection.invert([x, y]);
    if (!coords) return;

    // Find which country polygon was clicked
    let clickedId = null;
    for (const feat of continentFeatures) {
      if (d3.geoContains(feat, coords)) {
        clickedId = GEOJSON_ID_MAP[feat.id] || feat.id;
        break;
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
