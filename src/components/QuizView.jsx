import { useState, useEffect, useRef, useCallback } from 'react';
import useGameStore, { countriesData } from '../store/gameStore';
import MapQuizView from './MapQuizView';

const CATEGORIES = [
  { id: 'general', label: 'General', icon: '🎲' },
  { id: 'capital', label: 'Capitals', icon: '🏛️' },
  { id: 'largest_city', label: 'Largest Cities', icon: '🏙️' },
  { id: 'country_code', label: 'Country Codes', icon: '🔤' },
  { id: 'flag', label: 'Flags', icon: '🏁' },
];

const DIFFICULTIES = [
  { id: 'easy', label: 'Easy', color: '#22c55e' },
  { id: 'normal', label: 'Normal', color: '#eab308' },
  { id: 'hard', label: 'Hard', color: '#ef4444' },
];

const WILDCARD_TYPES = [
  { id: 'fiftyFifty', label: '50/50', icon: '🎯' },
  { id: 'regionReveal', label: 'Region', icon: '🌍' },
  { id: 'timeFreeze', label: 'Freeze', icon: '⏸️' },
  { id: 'skip', label: 'Skip', icon: '⏭️' },
];

const GAMEMODES = [
  { id: 'trivia', label: 'Trivia Quiz', icon: '🧠', desc: 'Answer geography questions' },
  { id: 'mapquiz', label: 'Map Challenge', icon: '🗺️', desc: 'Place countries on a blank map' },
];

export default function QuizView() {
  const {
    quizState, quizCategory, quizDifficulty,
    answerQuestion, endQuiz, startQuiz,
    setQuizCategory, setQuizDifficulty,
    useWildcard, wildcards,
  } = useGameStore();

  const [gamemode, setGamemode] = useState(null); // null = mode select
  const [selectedIdx, setSelectedIdx] = useState(null);
  const [showResult, setShowResult] = useState(false);
  const [timeLeft, setTimeLeft] = useState(10);
  const timerRef = useRef(null);
  const questionIdxRef = useRef(-1);

  // Timer logic
  useEffect(() => {
    if (gamemode === 'mapquiz') return;
    if (!quizState || quizState.isGameOver || !quizState.currentQuestion) return;

    // Reset timer on new question
    if (questionIdxRef.current !== quizState.questionIndex) {
      questionIdxRef.current = quizState.questionIndex;
      setTimeLeft(10);
    }

    if (showResult) return; // pause during result display
    if (quizState.timerFrozen) return; // time freeze wildcard

    timerRef.current = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 0.1) {
          clearInterval(timerRef.current);
          // Time's up — trigger wrong answer
          answerQuestion(-1);
          return 0;
        }
        return prev - 0.1;
      });
    }, 100);

    return () => clearInterval(timerRef.current);
  }, [gamemode, quizState?.questionIndex, quizState?.isGameOver, quizState?.timerFrozen, showResult, answerQuestion]);

  const handleAnswer = useCallback((index) => {
    if (showResult) return;
    clearInterval(timerRef.current);
    setSelectedIdx(index);
    setShowResult(true);

    const isCorrect = index === quizState.currentQuestion.correctIndex;
    setTimeout(() => {
      answerQuestion(index);
      setSelectedIdx(null);
      setShowResult(false);
    }, isCorrect ? 600 : 1200);
  }, [showResult, quizState, answerQuestion]);

  const handleWildcard = useCallback((type) => {
    useWildcard(type);
  }, [useWildcard]);

  // If map quiz mode, render that component
  if (gamemode === 'mapquiz') {
    return <MapQuizView onBack={() => setGamemode(null)} />;
  }

  // --- GAMEMODE SELECTION ---
  if (gamemode === null) {
    return (
      <div className="quiz-view">
        <div className="quiz-card quiz-select-screen">
          <div className="quiz-country-flag">🎮</div>
          <div className="quiz-question">Choose Your Gamemode</div>
          <div className="quiz-select-group">
            <div className="quiz-select-options">
              {GAMEMODES.map(m => (
                <button
                  key={m.id}
                  className="quiz-select-btn gamemode-btn"
                  onClick={() => setGamemode(m.id)}
                >
                  <span style={{ fontSize: '1.5rem' }}>{m.icon}</span>
                  <span style={{ fontWeight: 600 }}>{m.label}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.desc}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- TRIVIA SELECTION SCREEN ---
  if (!quizState) {
    return (
      <div className="quiz-view" >
        <div className="quiz-card quiz-select-screen">
          <div className="quiz-country-flag">🧠</div>
          <div className="quiz-question">Choose Your Challenge</div>

          <div className="quiz-select-group">
            <div className="quiz-select-label">Category</div>
            <div className="quiz-select-options">
              {CATEGORIES.map(c => (
                <button
                  key={c.id}
                  className={`quiz-select-btn ${quizCategory === c.id ? 'selected' : ''}`}
                  onClick={() => setQuizCategory(c.id)}
                >
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
          </div>

          <div className="quiz-select-group">
            <div className="quiz-select-label">Difficulty</div>
            <div className="quiz-select-options">
              {DIFFICULTIES.map(d => (
                <button
                  key={d.id}
                  className={`quiz-select-btn ${quizDifficulty === d.id ? 'selected' : ''}`}
                  onClick={() => setQuizDifficulty(d.id)}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '8px' }}>
            {quizDifficulty === 'easy' && 'Earn 3 coins, 30 LP, and 15 Credits per correct answer.'}
            {quizDifficulty === 'normal' && 'Earn 5 coins, 60 LP, and 30 Credits per correct answer.'}
            {quizDifficulty === 'hard' && 'Earn 10 coins, 100 LP, and 50 Credits per correct answer.'}
            {' '}10 seconds per question!
          </p>

          <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
            <button className="btn-secondary" onClick={() => setGamemode(null)}>
              ← Back
            </button>
            <button className="btn-primary" onClick={() => startQuiz()} style={{ flex: 1 }}>
              Start Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- GAME OVER SCREEN ---
  if (quizState.isGameOver) {
    const { score, earnedCoins = 0, earnedLP = 0, earnedCredits = 0 } = quizState;
    return (
      <div className="quiz-view" >
        <div className="game-over" style={{ animation: 'slideUp 0.4s ease' }}>
          <div className="game-over-title">Game Over!</div>
          <div className="game-over-score">{score}</div>
          <div className="game-over-detail">
            {score === 0
              ? 'Better luck next time!'
              : `You answered ${score} question${score > 1 ? 's' : ''} correctly!`}
          </div>
          <div className="game-over-rewards">
            <div className="reward-badge coins">🪙 +{earnedCoins}</div>
            <div className="reward-badge lp">⭐ +{earnedLP} LP</div>
            <div className="reward-badge credits">🎫 +{earnedCredits} Credits</div>
          </div>
          <div className="game-over-btns">
            <button className="btn-primary" onClick={() => { endQuiz(); startQuiz(); setSelectedIdx(null); setShowResult(false); questionIdxRef.current = -1; setTimeLeft(10); }}>
              Play Again
            </button>
            <button className="btn-secondary" onClick={endQuiz}>
              Back to Map
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- ACTIVE QUIZ ---
  const { currentQuestion, score, eliminatedOptions = [], revealedRegion } = quizState;
  const timerPercent = (timeLeft / 10) * 100;
  const timerColor = timeLeft > 5 ? 'green' : timeLeft > 3 ? 'yellow' : 'red';

  const getOptionClass = (index) => {
    if (eliminatedOptions.includes(index)) return 'quiz-option eliminated';
    if (!showResult) return 'quiz-option';
    if (index === currentQuestion.correctIndex) return 'quiz-option correct';
    if (index === selectedIdx && index !== currentQuestion.correctIndex) return 'quiz-option wrong';
    return 'quiz-option';
  };

  return (
    <div className="quiz-view" >
      <div className="quiz-score-bar">
        <div className="quiz-score">
          Score: <span>{score}</span>
        </div>
        <div className="quiz-streak">
          Question #{quizState.questionIndex + 1}
        </div>
        <div className="quiz-score">
          🪙 +{score * (quizDifficulty === 'easy' ? 3 : quizDifficulty === 'hard' ? 10 : 5)}
        </div>
      </div>

      <div className="quiz-card" key={quizState.questionIndex} style={{ animation: 'slideUp 0.3s ease' }}>
        <div className="quiz-timer-bar">
          <div
            className={`quiz-timer-fill ${timerColor}`}
            style={{ width: `${timerPercent}%` }}
          />
        </div>

        <div className="quiz-category">{currentQuestion.categoryLabel}</div>
        {currentQuestion.category === 'flag' && (
          <div className="quiz-country-flag">{currentQuestion.countryFlag}</div>
        )}
        <div className="quiz-question">{currentQuestion.question}</div>

        {revealedRegion && (
          <div className="quiz-region-hint">🌍 Region: {revealedRegion}</div>
        )}

        <div className="quiz-options">
          {currentQuestion.options.map((option, idx) => (
            <button
              key={idx}
              className={getOptionClass(idx)}
              onClick={() => handleAnswer(idx)}
              disabled={showResult || eliminatedOptions.includes(idx)}
            >
              {option}
            </button>
          ))}
        </div>

        <div className="wildcard-bar">
          {WILDCARD_TYPES.map(wc => (
            <button
              key={wc.id}
              className="wildcard-btn"
              disabled={!wildcards[wc.id] || showResult}
              onClick={() => handleWildcard(wc.id)}
              title={wc.label}
            >
              {wc.icon} {wc.label}
              {wildcards[wc.id] > 0 && <span className="wc-count">{wildcards[wc.id]}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
