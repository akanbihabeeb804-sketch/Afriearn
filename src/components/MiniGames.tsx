import React, { useMemo, useState } from 'react';
import { Award, Brain, CheckCircle2, Disc3, HelpCircle, RotateCcw, Coins } from 'lucide-react';
import { useAfriEarn } from '../context/AfriEarnContext';

type GameTab = 'spin' | 'quiz' | 'memory';

const WHEEL_COLORS = ['#132238', '#00A651', '#FF8A00', '#1c3150', '#008A43', '#D4A400', '#132238', '#00A651'];
const MEMORY_PAIRS = [
  { id: 'c', label: '₦', name: 'Naira' },
  { id: 'k', label: 'KSh', name: 'Shilling' },
  { id: 'g', label: 'GH₵', name: 'Cedi' },
  { id: 'r', label: 'R', name: 'Rand' },
  { id: 's', label: '★', name: 'Bonus' },
  { id: 'a', label: '↗', name: 'Rise' },
];

function createShuffledDeck() {
  const doubled = MEMORY_PAIRS.flatMap((p, idx) => [
    { key: `${p.id}-a-${idx}`, pairId: p.id, label: p.label, name: p.name },
    { key: `${p.id}-b-${idx}`, pairId: p.id, label: p.label, name: p.name },
  ]);
  for (let i = doubled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [doubled[i], doubled[j]] = [doubled[j], doubled[i]];
  }
  return doubled;
}

export function MiniGames() {
  const { state, currentUser, awardGamePoints, payForExtraGamePlay, getRemainingGamePlays } = useAfriEarn();
  const [activeTab, setActiveTab] = useState<GameTab>('spin');

  // Spin Wheel State
  const values = state.settings.gameRewards.spinWheelValues.length >= 4
    ? state.settings.gameRewards.spinWheelValues.slice(0, 8)
    : [5, 10, 15, 25, 40, 50, 75, 100];
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [lastSpinWin, setLastSpinWin] = useState<number | null>(null);

  // Quiz State
  const quizQuestions = state.quizQuestions.slice(0, 5);
  const [quizStarted, setQuizStarted] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  // Memory Match State
  const [deck, setDeck] = useState(createShuffledDeck);
  const [flippedKeys, setFlippedKeys] = useState<string[]>([]);
  const [matchedIds, setMatchedIds] = useState<string[]>([]);
  const [memoryMoves, setMemoryMoves] = useState(0);
  const [memoryActive, setMemoryActive] = useState(false);
  const [memoryWon, setMemoryWon] = useState(false);

  const playsInfo = getRemainingGamePlays(activeTab);
  const sliceAngle = 360 / values.length;

  const ensureCanPlay = (game: GameTab): boolean => {
    if (state.settings.pauseGames) return false;
    const p = getRemainingGamePlays(game);
    if (p.freeLeft > 0) return true;
    const paid = payForExtraGamePlay(game);
    return paid.ok;
  };

  // Spin handler
  const handleSpin = () => {
    if (spinning) return;
    if (!ensureCanPlay('spin')) return;
    setSpinning(true);
    setLastSpinWin(null);

    const winIndex = Math.floor(Math.random() * values.length);
    const wonValue = values[winIndex];
    const targetSliceCenter = winIndex * sliceAngle + sliceAngle / 2;
    const nextRotation = rotation + 360 * 5 + (360 - targetSliceCenter - (rotation % 360));
    setRotation(nextRotation);

    window.setTimeout(() => {
      setSpinning(false);
      setLastSpinWin(wonValue);
      awardGamePoints('spin', wonValue, `Spin Wheel (${wonValue} base pts)`);
    }, 2600);
  };

  // Quiz handlers
  const startQuiz = () => {
    if (!ensureCanPlay('quiz')) return;
    setQuizStarted(true);
    setQuizIndex(0);
    setQuizCorrect(0);
    setQuizFinished(false);
    setSelectedOption(null);
  };

  const handleAnswer = (optIdx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(optIdx);
    const currentQ = quizQuestions[quizIndex];
    const isCorrect = optIdx === currentQ.correctIndex;
    const nextCorrect = quizCorrect + (isCorrect ? 1 : 0);
    if (isCorrect) setQuizCorrect(nextCorrect);

    window.setTimeout(() => {
      if (quizIndex + 1 < quizQuestions.length) {
        setQuizIndex((i) => i + 1);
        setSelectedOption(null);
      } else {
        setQuizFinished(true);
        const totalBase = nextCorrect * state.settings.gameRewards.quizPointsPerCorrect;
        awardGamePoints('quiz', Math.max(5, totalBase), `Daily Quiz (${nextCorrect}/${quizQuestions.length} correct)`);
      }
    }, 650);
  };

  // Memory Match handlers
  const startMemory = () => {
    if (!ensureCanPlay('memory')) return;
    setDeck(createShuffledDeck());
    setFlippedKeys([]);
    setMatchedIds([]);
    setMemoryMoves(0);
    setMemoryWon(false);
    setMemoryActive(true);
  };

  const handleFlipCard = (cardKey: string, pairId: string) => {
    if (!memoryActive || memoryWon) return;
    if (flippedKeys.length === 2 || flippedKeys.includes(cardKey) || matchedIds.includes(pairId)) return;

    const nextFlipped = [...flippedKeys, cardKey];
    setFlippedKeys(nextFlipped);

    if (nextFlipped.length === 2) {
      setMemoryMoves((m) => m + 1);
      const [firstKey, secondKey] = nextFlipped;
      const firstCard = deck.find((c) => c.key === firstKey);
      const secondCard = deck.find((c) => c.key === secondKey);
      if (firstCard && secondCard && firstCard.pairId === secondCard.pairId) {
        const nextMatched = [...matchedIds, firstCard.pairId];
        setMatchedIds(nextMatched);
        setFlippedKeys([]);
        if (nextMatched.length === MEMORY_PAIRS.length) {
          setMemoryWon(true);
          awardGamePoints(
            'memory',
            state.settings.gameRewards.memoryMatchReward,
            `Memory Match (${memoryMoves + 1} moves)`
          );
        }
      } else {
        window.setTimeout(() => setFlippedKeys([]), 680);
      }
    }
  };

  const wheelPaths = useMemo(() => {
    const r = 138;
    const cx = 150;
    const cy = 150;
    return values.map((val, i) => {
      const startDeg = i * sliceAngle - 90;
      const endDeg = (i + 1) * sliceAngle - 90;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(startRad);
      const y1 = cy + r * Math.sin(startRad);
      const x2 = cx + r * Math.cos(endRad);
      const y2 = cy + r * Math.sin(endRad);
      const largeArc = sliceAngle > 180 ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
      const midRad = ((startDeg + endDeg) / 2) * (Math.PI / 180);
      const tx = cx + r * 0.65 * Math.cos(midRad);
      const ty = cy + r * 0.65 * Math.sin(midRad);
      return { d, tx, ty, val, color: WHEEL_COLORS[i % WHEEL_COLORS.length], textAngle: (startDeg + endDeg) / 2 + 90 };
    });
  }, [values, sliceAngle]);

  return (
    <div className="space-y-6">
      {state.settings.pauseGames && (
        <div className="rounded-2xl bg-[#FF8A00]/12 border border-[#FF8A00]/35 px-5 py-4 text-sm font-medium text-[#132238]">
          Mini games are temporarily paused by the administrator. Check back shortly.
        </div>
      )}

      {/* Game Header & Segmented Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 p-1 bg-white rounded-2xl border border-[#132238]/10 self-start">
          {(
            [
              ['spin', 'Spin Wheel', Disc3],
              ['quiz', 'Daily Quiz', HelpCircle],
              ['memory', 'Memory Match', Brain],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === id ? 'bg-[#132238] text-white' : 'text-[#132238]/70 hover:text-[#132238]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-4 text-xs text-[#132238]/75">
          <span>
            Free Plays Left: <strong className="text-[#00A651] tabular-nums">{playsInfo.freeLeft}/{playsInfo.limit}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Extra Lives: <strong className="text-[#FF8A00] tabular-nums">{playsInfo.extraLives}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>Extra Play: <strong className="tabular-nums">{state.settings.extraGamePlayCostPoints} pts</strong></span>
        </div>
      </div>

      {/* SPIN WHEEL */}
      {activeTab === 'spin' && (
        <div className="rounded-3xl bg-white p-8 sm:p-10 border border-[#132238]/8 shadow-sm grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="relative w-[290px] h-[290px] sm:w-[320px] sm:h-[320px]">
              {/* Top Pointer */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[20px] border-l-transparent border-r-transparent border-t-[#FFD400] drop-shadow" />
              <svg
                viewBox="0 0 300 300"
                className="w-full h-full drop-shadow-lg"
                style={{
                  transform: `rotate(${rotation}deg)`,
                  transition: spinning ? 'transform 2.55s cubic-bezier(0.12, 0.85, 0.14, 1)' : 'none',
                }}
              >
                <circle cx="150" cy="150" r="146" fill="#132238" />
                {wheelPaths.map((slice, idx) => (
                  <g key={idx}>
                    <path d={slice.d} fill={slice.color} stroke="#FFFFFF" strokeWidth="2" />
                    <text
                      x={slice.tx}
                      y={slice.ty}
                      fill="#FFFFFF"
                      fontSize="16"
                      fontWeight="800"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${slice.textAngle}, ${slice.tx}, ${slice.ty})`}
                    >
                      {slice.val}
                    </text>
                  </g>
                ))}
                <circle cx="150" cy="150" r="24" fill="#FFD400" stroke="#132238" strokeWidth="4" />
              </svg>
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div>
              <p className="text-xs font-semibold text-[#00A651] mb-1">Daily Bonus Wheel</p>
              <h2 className="font-display font-extrabold text-3xl text-[#132238]">Spin & Win Reward Points</h2>
              <p className="text-sm text-[#101613]/70 mt-2 leading-relaxed">
                Spin to land between {Math.min(...values)} and {Math.max(...values)} base points.{' '}
                {currentUser.plan === 'pro'
                  ? `Your Pro plan multiplies every win by ${state.settings.planRewards.proRewardMultiplier}x.`
                  : 'Upgrade to Pro to double every spin result.'}
              </p>
            </div>

            {lastSpinWin !== null && (
              <div className="rounded-2xl bg-[#00A651]/10 border border-[#00A651]/30 p-4 flex items-center gap-3">
                <Coins className="w-6 h-6 text-[#00A651] shrink-0" />
                <div>
                  <p className="font-display font-bold text-base text-[#132238]">Wheel landed on {lastSpinWin} pts</p>
                  <p className="text-xs text-[#006B34]">Points credited directly to your wallet balance.</p>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={spinning || state.settings.pauseGames}
              onClick={handleSpin}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm shadow-md shadow-[#00A651]/25 transition-colors disabled:opacity-50"
            >
              {spinning
                ? 'Spinning...'
                : playsInfo.freeLeft > 0
                ? 'Spin Now (Free Play)'
                : playsInfo.extraLives > 0
                ? 'Spin Now (1 Extra Life)'
                : `Spin Now (${state.settings.extraGamePlayCostPoints} pts)`}
            </button>
          </div>
        </div>
      )}

      {/* DAILY QUIZ */}
      {activeTab === 'quiz' && (
        <div className="rounded-3xl bg-white p-8 sm:p-10 border border-[#132238]/8 shadow-sm max-w-3xl">
          {!quizStarted ? (
            <div className="space-y-5">
              <div className="w-12 h-12 rounded-2xl bg-[#132238] text-[#FFD400] flex items-center justify-center">
                <HelpCircle className="w-6 h-6" />
              </div>
              <h2 className="font-display font-extrabold text-3xl text-[#132238]">Daily Quiz Challenge</h2>
              <p className="text-sm text-[#101613]/72 leading-relaxed">
                Answer {quizQuestions.length} quick questions on digital skills and African fintech. Earn{' '}
                <strong>{state.settings.gameRewards.quizPointsPerCorrect} base points</strong> per correct answer.
              </p>
              <button
                type="button"
                disabled={state.settings.pauseGames}
                onClick={startQuiz}
                className="px-7 py-3.5 rounded-2xl bg-[#00A651] hover:bg-[#008A43] text-white font-semibold text-sm disabled:opacity-50"
              >
                {playsInfo.freeLeft > 0
                  ? 'Start 5-Question Quiz'
                  : `Play Again (${state.settings.extraGamePlayCostPoints} pts)`}
              </button>
            </div>
          ) : quizFinished ? (
            <div className="space-y-5 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-[#00A651]/12 text-[#00A651] flex items-center justify-center mx-auto">
                <Award className="w-9 h-9" />
              </div>
              <h2 className="font-display font-extrabold text-3xl text-[#132238]">
                You scored {quizCorrect} / {quizQuestions.length}
              </h2>
              <p className="text-sm text-[#101613]/70">
                Your points have been credited to your AfriEarn reward balance.
              </p>
              <button
                type="button"
                onClick={() => setQuizStarted(false)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#132238] text-white font-semibold text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                Play Another Round
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex items-center justify-between text-xs font-semibold text-[#132238]/65">
                <span>Question {quizIndex + 1} of {quizQuestions.length}</span>
                <span className="text-[#00A651] tabular-nums">Score: {quizCorrect}</span>
              </div>
              <div className="h-2 rounded-full bg-[#F7F9F5] overflow-hidden">
                <div
                  className="h-full bg-[#00A651] transition-all duration-300"
                  style={{ width: `${((quizIndex + 1) / quizQuestions.length) * 100}%` }}
                />
              </div>

              <h3 className="font-display font-bold text-xl text-[#132238]">
                {quizQuestions[quizIndex].question}
              </h3>

              <div className="grid gap-3">
                {quizQuestions[quizIndex].options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === quizQuestions[quizIndex].correctIndex;
                  let style = 'border-[#132238]/12 hover:border-[#00A651] bg-[#F7F9F5]/60 text-[#132238]';
                  if (selectedOption !== null) {
                    if (isCorrect) style = 'border-[#00A651] bg-[#00A651]/12 text-[#006B34]';
                    else if (isPicked) style = 'border-red-400 bg-red-50 text-red-700';
                  }
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleAnswer(idx)}
                      className={`text-left rounded-2xl border px-5 py-4 text-sm font-medium transition-all ${style}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MEMORY MATCH */}
      {activeTab === 'memory' && (
        <div className="rounded-3xl bg-white p-8 border border-[#132238]/8 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-display font-extrabold text-2xl text-[#132238]">Memory Match</h2>
              <p className="text-sm text-[#101613]/68 mt-0.5">
                Match all 6 currency & growth pairs to win {state.settings.gameRewards.memoryMatchReward} base points.
              </p>
            </div>
            <div className="flex items-center gap-4">
              {memoryActive && (
                <span className="text-xs font-semibold text-[#132238]/75 tabular-nums">
                  Moves: {memoryMoves} · Matched: {matchedIds.length}/{MEMORY_PAIRS.length}
                </span>
              )}
              <button
                type="button"
                disabled={state.settings.pauseGames}
                onClick={startMemory}
                className="px-5 py-2.5 rounded-xl bg-[#00A651] hover:bg-[#008A43] text-white text-xs font-semibold disabled:opacity-50 whitespace-nowrap"
              >
                {memoryActive ? 'New Game' : 'Start Memory Match'}
              </button>
            </div>
          </div>

          {!memoryActive ? (
            <div className="rounded-2xl bg-[#F7F9F5] p-10 text-center border border-[#132238]/6">
              <Brain className="w-10 h-10 text-[#132238]/40 mx-auto mb-3" />
              <p className="text-sm font-medium text-[#132238]/80">
                Press “Start Memory Match” to flip cards and win instant bonus points.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {memoryWon && (
                <div className="rounded-2xl bg-[#00A651]/10 border border-[#00A651]/30 p-4 flex items-center gap-3 text-sm font-semibold text-[#006B34]">
                  <CheckCircle2 className="w-5 h-5" />
                  Completed in {memoryMoves} moves! Reward points added to your wallet.
                </div>
              )}
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 sm:gap-4 max-w-xl mx-auto">
                {deck.map((card) => {
                  const isRevealed = flippedKeys.includes(card.key) || matchedIds.includes(card.pairId);
                  const isMatched = matchedIds.includes(card.pairId);
                  return (
                    <button
                      key={card.key}
                      type="button"
                      onClick={() => handleFlipCard(card.key, card.pairId)}
                      aria-label={isRevealed ? card.name : 'Hidden memory card'}
                      className={`aspect-square rounded-2xl border-2 font-display font-extrabold flex flex-col items-center justify-center transition-all ${
                        isMatched
                          ? 'bg-[#00A651] border-[#00A651] text-white scale-[0.98]'
                          : isRevealed
                          ? 'bg-[#FFD400]/20 border-[#FFD400] text-[#132238]'
                          : 'bg-[#132238] border-[#132238] text-[#FFD400]/40 hover:bg-[#1c3150]'
                      }`}
                    >
                      {isRevealed ? (
                        <>
                          <span className="text-2xl">{card.label}</span>
                          <span className="text-[10px] font-sans font-medium mt-1 opacity-85">{card.name}</span>
                        </>
                      ) : (
                        <span className="text-xl">?</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
