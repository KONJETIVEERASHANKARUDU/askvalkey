import { useState, useEffect, useRef } from 'react';

const TOTAL_QUESTIONS = 10;
const ANSWER_TIME_LIMIT = 15; // seconds

const RANK_COLORS = ['text-yellow-400', 'text-slate-300', 'text-amber-600'];

export default function QuizMode() {
  const [phase, setPhase] = useState('lobby'); // lobby | playing | done
  const [playerName, setPlayerName] = useState('');
  const [sessionId] = useState(() => `quiz_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
  const [question, setQuestion] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [totalScore, setTotalScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ANSWER_TIME_LIMIT);
  const [leaderboard, setLeaderboard] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const timerRef = useRef(null);

  const fetchLeaderboard = async () => {
    const res = await fetch('/api/quiz/leaderboard');
    setLeaderboard(await res.json());
  };

  useEffect(() => { fetchLeaderboard(); }, []);

  const startQuiz = async () => {
    if (!playerName.trim()) return;
    await fetch('/api/quiz/start', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, playerName: playerName.trim() }),
    });
    await loadQuestion(0);
    setPhase('playing');
  };

  const loadQuestion = async (idx) => {
    const res = await fetch(`/api/quiz/question/${idx}`);
    const data = await res.json();
    if (data.done) { setPhase('done'); fetchLeaderboard(); return; }
    setQuestion(data);
    setQIndex(idx);
    setSelected(null);
    setResult(null);
    setTimeLeft(ANSWER_TIME_LIMIT);
    setStartTime(Date.now());
  };

  // Timer countdown
  useEffect(() => {
    if (phase !== 'playing' || result) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          // Auto-submit with -1 (no answer)
          submitAnswer(-1);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [question, phase]);

  const submitAnswer = async (option) => {
    clearInterval(timerRef.current);
    if (selected !== null) return;
    setSelected(option);
    const timeMs = Date.now() - (startTime || Date.now());
    const res = await fetch('/api/quiz/answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId, questionIndex: qIndex, selectedOption: option, timeMs }),
    });
    const data = await res.json();
    setResult(data);
    setTotalScore(data.totalScore);
    if (data.done) {
      setTimeout(() => { setPhase('done'); fetchLeaderboard(); }, 2500);
    }
  };

  const nextQuestion = () => {
    loadQuestion(qIndex + 1);
  };

  // ─── LOBBY ────────────────────────────────────────────────────────────────────
  if (phase === 'lobby') {
    return (
      <div className="flex flex-col gap-4 h-full overflow-y-auto">
        <div className="bg-gradient-to-br from-violet-900/50 to-slate-800 rounded-xl p-6 border border-violet-700/40 text-center">
          <div className="text-4xl mb-2">🎮</div>
          <h2 className="text-white text-2xl font-bold mb-1">Valkey Quiz</h2>
          <p className="text-slate-400 text-sm">10 questions · Kahoot-style · Valkey-powered leaderboard</p>
        </div>

        <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
          <label className="text-slate-300 text-sm font-medium block mb-2">Your name</label>
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && startQuiz()}
            placeholder="Enter your name..."
            maxLength={20}
            className="w-full bg-slate-900 border border-slate-700 text-white rounded-lg px-4 py-3 focus:outline-none focus:border-violet-500 mb-3"
          />
          <button
            onClick={startQuiz}
            disabled={!playerName.trim()}
            className="w-full py-3 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white rounded-lg font-semibold transition-colors"
          >
            Start Quiz ▶
          </button>
        </div>

        {leaderboard.length > 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-700 text-slate-400 text-xs font-semibold uppercase tracking-wider">
              🏆 All-time Leaderboard (Valkey Sorted Set)
            </div>
            <div className="divide-y divide-slate-700/50">
              {leaderboard.map((entry, i) => (
                <div key={i} className="flex items-center justify-between px-4 py-2">
                  <div className="flex items-center gap-3">
                    <span className={`font-bold text-sm ${RANK_COLORS[i] || 'text-slate-400'}`}>#{i + 1}</span>
                    <span className="text-white text-sm">{entry.name}</span>
                  </div>
                  <span className="text-violet-300 font-mono text-sm">{entry.score.toLocaleString()} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ─── DONE ─────────────────────────────────────────────────────────────────────
  if (phase === 'done') {
    const myRank = leaderboard.findIndex((e) => e.name === playerName.trim()) + 1;
    return (
      <div className="flex flex-col gap-4 h-full overflow-y-auto">
        <div className="bg-gradient-to-br from-emerald-900/50 to-slate-800 rounded-xl p-6 border border-emerald-700/40 text-center">
          <div className="text-5xl mb-2">{totalScore >= 1000 ? '🏆' : totalScore >= 500 ? '🥈' : '🎉'}</div>
          <h2 className="text-white text-2xl font-bold mb-1">Quiz Complete!</h2>
          <div className="text-emerald-300 text-4xl font-bold my-2">{totalScore.toLocaleString()}</div>
          <p className="text-slate-400 text-sm">points</p>
          {myRank > 0 && (
            <p className="text-violet-300 mt-2 text-sm">You're #{myRank} on the leaderboard!</p>
          )}
        </div>

        {leaderboard.length > 0 && (
          <div className="bg-slate-800 rounded-xl border border-slate-700 overflow-hidden">
            <div className="px-4 py-2 border-b border-slate-700 text-slate-400 text-xs font-semibold uppercase tracking-wider">
              🏆 Updated Leaderboard
            </div>
            <div className="divide-y divide-slate-700/50">
              {leaderboard.map((entry, i) => (
                <div
                  key={i}
                  className={`flex items-center justify-between px-4 py-2 ${entry.name === playerName.trim() ? 'bg-violet-900/30' : ''}`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`font-bold text-sm ${RANK_COLORS[i] || 'text-slate-400'}`}>#{i + 1}</span>
                    <span className={`text-sm ${entry.name === playerName.trim() ? 'text-violet-200 font-semibold' : 'text-white'}`}>
                      {entry.name} {entry.name === playerName.trim() ? '← you' : ''}
                    </span>
                  </div>
                  <span className="text-violet-300 font-mono text-sm">{entry.score.toLocaleString()} pts</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <button
          onClick={() => { setPhase('lobby'); setTotalScore(0); setQIndex(0); fetchLeaderboard(); }}
          className="w-full py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-xl font-semibold transition-colors"
        >
          Play Again
        </button>
      </div>
    );
  }

  // ─── PLAYING ──────────────────────────────────────────────────────────────────
  const timerPct = (timeLeft / ANSWER_TIME_LIMIT) * 100;
  const timerColor = timerPct > 50 ? 'bg-emerald-500' : timerPct > 25 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto">
      {/* Progress + score */}
      <div className="flex items-center justify-between">
        <div className="text-slate-400 text-sm">
          Question <span className="text-white font-bold">{qIndex + 1}</span> / {TOTAL_QUESTIONS}
        </div>
        <div className="text-violet-300 font-mono font-bold">{totalScore.toLocaleString()} pts</div>
        <div className={`text-sm font-mono font-bold ${timeLeft <= 5 ? 'text-red-400 animate-pulse' : 'text-white'}`}>
          ⏱ {timeLeft}s
        </div>
      </div>

      {/* Timer bar */}
      <div className="h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-1000 ${timerColor}`}
          style={{ width: `${timerPct}%` }}
        />
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5">
        {Array.from({ length: TOTAL_QUESTIONS }).map((_, i) => (
          <div
            key={i}
            className={`flex-1 h-1.5 rounded-full ${
              i < qIndex ? 'bg-violet-500' : i === qIndex ? 'bg-white' : 'bg-slate-700'
            }`}
          />
        ))}
      </div>

      {question && (
        <>
          {/* Question */}
          <div className="bg-slate-800 rounded-xl p-5 border border-slate-700">
            <div className="text-white font-semibold text-lg leading-snug">{question.question}</div>
            <div className="text-slate-500 text-xs mt-1">+{question.points} pts base{result ? '' : ' + time bonus'}</div>
          </div>

          {/* Options */}
          <div className="grid grid-cols-1 gap-2">
            {question.options.map((opt, i) => {
              let style = 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700 hover:border-violet-500';
              if (result) {
                if (i === result.correctAnswer) style = 'bg-emerald-900/60 border-emerald-500 text-emerald-200';
                else if (i === selected && !result.correct) style = 'bg-red-900/60 border-red-500 text-red-200';
                else style = 'bg-slate-800 border-slate-700 text-slate-500';
              } else if (selected === i) {
                style = 'bg-violet-900/60 border-violet-500 text-violet-200';
              }
              const letters = ['A', 'B', 'C', 'D'];
              return (
                <button
                  key={i}
                  onClick={() => !result && submitAnswer(i)}
                  disabled={!!result}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border transition-all text-left ${style}`}
                >
                  <span className="font-bold text-sm shrink-0 w-6 text-center">{letters[i]}</span>
                  <span className="text-sm">{opt}</span>
                </button>
              );
            })}
          </div>

          {/* Result feedback */}
          {result && (
            <div className={`rounded-xl p-4 border ${result.correct ? 'bg-emerald-900/30 border-emerald-700' : 'bg-red-900/30 border-red-700'}`}>
              <div className={`font-bold mb-1 ${result.correct ? 'text-emerald-300' : 'text-red-300'}`}>
                {result.correct ? `✓ Correct! +${result.earned} pts` : '✗ Wrong!'}
              </div>
              <div className="text-slate-300 text-sm">{result.explanation}</div>
              {!result.done && (
                <button
                  onClick={nextQuestion}
                  className="mt-3 px-4 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-lg text-sm font-semibold transition-colors"
                >
                  Next Question →
                </button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
