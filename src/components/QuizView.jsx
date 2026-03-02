import { useState } from 'react';
import useGameStore from '../store/gameStore';

export default function QuizView() {
    const { quizState, answerQuestion, endQuiz, startQuiz } = useGameStore();
    const [selectedIdx, setSelectedIdx] = useState(null);
    const [showResult, setShowResult] = useState(false);

    if (!quizState) {
        return (
            <div className="quiz-view" onClick={(e) => e.stopPropagation()}>
                <div className="quiz-card">
                    <div className="quiz-country-flag">🧠</div>
                    <div className="quiz-question">Ready to start?</div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '24px' }}>
                        You'll be quizzed on all 194 countries. Earn 5 coins for each correct answer! If you leave the quiz early, you lose all rewards for that session.
                    </p>
                    <button className="btn-primary" onClick={() => startQuiz()}>
                        Yes
                    </button>
                </div>
            </div>
        );
    }

    if (quizState.isGameOver) {
        return (
            <div className="quiz-view" onClick={(e) => e.stopPropagation()}>
                <div className="game-over" style={{ animation: 'slideUp 0.4s ease' }}>
                    <div className="game-over-title">Game Over!</div>
                    <div className="game-over-score">{quizState.score}</div>
                    <div className="game-over-detail">
                        {quizState.score === 0
                            ? 'Better luck next time!'
                            : `You answered ${quizState.score} question${quizState.score > 1 ? 's' : ''} correctly!`}
                    </div>
                    <div className="game-over-coins">
                        🪙 +{quizState.score * 5} coins earned
                    </div>
                    <div className="game-over-btns">
                        <button className="btn-primary" onClick={() => { endQuiz(); startQuiz(); setSelectedIdx(null); setShowResult(false); }}>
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

    const { currentQuestion, score } = quizState;

    const handleAnswer = (index) => {
        if (showResult) return;
        setSelectedIdx(index);
        setShowResult(true);

        setTimeout(() => {
            answerQuestion(index);
            setSelectedIdx(null);
            setShowResult(false);
        }, index === currentQuestion.correctIndex ? 600 : 1200);
    };

    const getOptionClass = (index) => {
        if (!showResult) return 'quiz-option';
        if (index === currentQuestion.correctIndex) return 'quiz-option correct';
        if (index === selectedIdx && index !== currentQuestion.correctIndex) return 'quiz-option wrong';
        return 'quiz-option';
    };

    return (
        <div className="quiz-view" onClick={(e) => e.stopPropagation()}>
            <div className="quiz-score-bar">
                <div className="quiz-score">
                    Score: <span>{score}</span>
                </div>
                <div className="quiz-streak">
                    Question #{quizState.questionIndex + 1}
                </div>
                <div className="quiz-score">
                    🪙 +{score * 5}
                </div>
            </div>

            <div className="quiz-card" key={quizState.questionIndex} style={{ animation: 'slideUp 0.3s ease' }}>
                <div className="quiz-category">{currentQuestion.categoryLabel}</div>
                {currentQuestion.category === 'flag' && (
                    <div className="quiz-country-flag">
                        {currentQuestion.countryFlag}
                    </div>
                )}
                <div className="quiz-question">{currentQuestion.question}</div>
                <div className="quiz-options">
                    {currentQuestion.options.map((option, idx) => (
                        <button
                            key={idx}
                            className={getOptionClass(idx)}
                            onClick={() => handleAnswer(idx)}
                            disabled={showResult}
                        >
                            {option}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
