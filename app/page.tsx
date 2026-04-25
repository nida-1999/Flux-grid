"use client";

import { useCallback, useEffect, useState, memo } from "react";
import { playSound } from "./utils/sounds";

interface IProps {
  id: number;
  number: number;
}

interface ScoreEntry {
  score: number;
  moves: number;
  time: number;
  grid: number;
  date: string;
}

// Memoized Card Component
const Card = memo(({ 
  id, 
  number, 
  isFlipped, 
  isMatched, 
  onClick, 
  size 
}: { 
  id: number; 
  number: number; 
  isFlipped: boolean; 
  isMatched: boolean; 
  onClick: (id: number) => void;
  size: string;
}) => {
  return (
    <div
      onClick={() => onClick(id)}
      className={`${size} cursor-pointer perspective-1000 ${
        isFlipped ? "card-flipped" : ""
      }`}
    >
      <div className="relative w-full h-full preserve-3d card-inner rounded-xl sm:rounded-2xl">
        {/* Card Front (The hidden side) */}
        <div className="absolute inset-0 bg-secondary/20 rounded-xl sm:rounded-2xl border border-secondary/30 backface-hidden flex items-center justify-center text-primary/40 font-serif hover:bg-secondary/30 transition-colors shadow-inner">
          ?
        </div>

        {/* Card Back (The number side) */}
        <div
          className={`absolute inset-0 rounded-xl sm:rounded-2xl shadow-xl backface-hidden rotate-y-180 flex items-center justify-center font-serif font-black transition-all duration-500 border-2 ${
            isMatched
              ? "bg-neutral text-white border-primary/20 match-glow scale-105 opacity-90 shadow-none"
              : "bg-primary text-white border-primary/30 shadow-primary/20 shadow-lg"
          }`}
        >
          {number}
        </div>
      </div>
    </div>
  );
});

Card.displayName = "Card";

// Memoized Grid Component
const GameGrid = memo(({ 
  cards, 
  flipCard, 
  matchedCard, 
  onCardClick, 
  gridSize,
  cardSize,
  won
}: { 
  cards: IProps[]; 
  flipCard: number[]; 
  matchedCard: number[]; 
  onCardClick: (card: IProps) => void;
  gridSize: number;
  cardSize: string;
  won: boolean;
}) => {
  return (
    <div
      className="grid gap-3 p-4 sm:p-8 glass-panel rounded-3xl border-secondary/10"
      style={{
        gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))`,
      }}
    >
      {cards?.map((e) => (
        <Card
          key={e.id}
          id={e.id}
          number={e.number}
          isFlipped={flipCard.includes(e.id) || matchedCard.includes(e.id)}
          isMatched={matchedCard.includes(e.id)}
          size={cardSize}
          onClick={() => {
            if (!matchedCard.includes(e.id) && !won && flipCard.length < 2) {
              onCardClick(e);
            }
          }}
        />
      ))}
    </div>
  );
});

GameGrid.displayName = "GameGrid";

// Timer Component to prevent full-page re-renders
const TimerDisplay = ({ 
  isActive, 
  won, 
  onFinish 
}: { 
  isActive: boolean; 
  won: boolean; 
  onFinish: (time: number) => void;
}) => {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    let interval: any = null;
    if (isActive && !won) {
      interval = setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
      if (won) {
        onFinish(seconds);
      }
    }
    return () => clearInterval(interval);
  }, [isActive, won]);

  // Reset timer when game is not active (like on reset)
  useEffect(() => {
    if (!isActive && seconds !== 0) {
      setSeconds(0);
    }
  }, [isActive]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  return <span>{formatTime(seconds)}</span>;
};

const Memory = () => {
  const [grid, setGrid] = useState(4);
  const [card, setCard] = useState<IProps[]>([]);
  const [flipCard, setFlipCard] = useState<number[]>([]);
  const [matchedCard, setMatchedCard] = useState<number[]>([]);
  const [won, setWon] = useState(false);
  const [moves, setMoves] = useState(0);
  const [timer, setTimer] = useState(0);
  const [isActive, setIsActive] = useState(false);
  const [highScores, setHighScores] = useState<ScoreEntry[]>([]);
  const [currentScore, setCurrentScore] = useState(0);

  function initializeGame() {
    const totalCard = grid * grid;
    const pairCount = Math.ceil(totalCard / 2);
    const number = [...Array(pairCount).keys()].map((ele) => ele + 1);
    const shuffledCard = [...number, ...number]
      .sort(() => Math.random() - 0.5)
      .slice(0, totalCard)
      .map((e, index) => ({
        id: index,
        number: e,
      }));
    setCard(shuffledCard);
    setMatchedCard([]);
    setFlipCard([]);
    setWon(false);
    setMoves(0);
    setTimer(0);
    setIsActive(false);
  }

  useEffect(() => {
    initializeGame();
  }, [grid]);

  useEffect(() => {
    const savedScores = localStorage.getItem("flux-grid-scores");
    if (savedScores) {
      setHighScores(JSON.parse(savedScores));
    }
  }, []);

  useEffect(() => {
    if (card.length === 0) return;

    const isOdd = card.length % 2 !== 0;
    if (isOdd) {
      if (matchedCard.length === card.length - 1) {
        setWon(true);
      }
    } else {
      if (matchedCard.length > 0 && matchedCard.length === card.length) {
        setWon(true);
      }
    }
  }, [matchedCard, card.length]);

  useEffect(() => {
    const savedScores = localStorage.getItem("flux-grid-scores");
    if (savedScores) {
      setHighScores(JSON.parse(savedScores));
    }
  }, []);

  useEffect(() => {
    if (won && timer > 0) {
      const scoreValue = Math.max(
        0,
        grid * grid * 100 - moves * 10 - timer * 2,
      );
      setCurrentScore(scoreValue);

      const newScore: ScoreEntry = {
        score: scoreValue,
        moves,
        time: timer,
        grid,
        date: new Date().toLocaleDateString(),
      };

      const updatedScores = [...highScores, newScore]
        .sort((a, b) => b.score - a.score)
        .slice(0, 5);

      setHighScores(updatedScores);
      localStorage.setItem("flux-grid-scores", JSON.stringify(updatedScores));
    }
  }, [won, timer]);

  const handleSelection = useCallback((e: IProps) => {
    if (!isActive) setIsActive(true);

    if (flipCard.length === 0) {
      setFlipCard([e.id]);
      playSound("flip");
    } else if (flipCard.length === 1 && e.id === flipCard[0]) {
      return;
    } else if (flipCard.length === 1 && e.number === card[flipCard[0]].number) {
      setMatchedCard((prev) => [...prev, e.id, flipCard[0]]);
      setFlipCard([]);
      setMoves((prev) => prev + 1);
      playSound("match");
    } else if (flipCard.length === 1) {
      setFlipCard((prev) => [...prev, e.id]);
      setMoves((prev) => prev + 1);
      playSound("flip");
      setTimeout(() => {
        setFlipCard([]);
        playSound("unmatch");
      }, 800);
    }
  }, [isActive, flipCard, card, matchedCard, playSound]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const getCardSize = () => {
    if (grid <= 2) return "w-24 h-24 sm:w-32 sm:h-32 text-4xl";
    if (grid <= 4) return "w-16 h-16 sm:w-24 sm:h-24 text-3xl";
    if (grid <= 6) return "w-12 h-12 sm:w-16 sm:h-16 text-2xl";
    return "w-10 h-10 sm:w-12 sm:h-12 text-xl";
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row items-center lg:items-start justify-center p-4 lg:p-12 gap-12 font-inter max-w-7xl mx-auto">
      {/* Main Game Area */}
      <div className="max-w-xl w-full flex flex-col items-center gap-8 order-1 lg:order-1">
        {/* Flux Grid Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl sm:text-6xl title-serif">Flux Grid</h1>
          <div className="flex items-center justify-center gap-8 text-secondary font-bold uppercase tracking-widest text-xs">
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              Moves: {moves}
            </span>
            <span className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              Time: <TimerDisplay isActive={isActive} won={won} onFinish={setTimer} />
            </span>
          </div>
        </div>

        {/* Level Selector */}
        <div className="glass-panel p-2 rounded-2xl flex gap-1 border-secondary/20">
          {[2, 4, 6, 8].map((size) => (
            <button
              key={size}
              onClick={() => setGrid(size)}
              className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all duration-500 font-inter cursor-pointer ${
                grid === size
                  ? "bg-primary text-white shadow-lg shadow-primary/20"
                  : "text-secondary hover:text-primary hover:bg-primary/5"
              }`}
            >
              {size}x{size}
            </button>
          ))}
        </div>

        {/* Game Grid */}
        <GameGrid
          cards={card}
          flipCard={flipCard}
          matchedCard={matchedCard}
          onCardClick={handleSelection}
          gridSize={grid}
          cardSize={getCardSize()}
          won={won}
        />

        <button
          onClick={initializeGame}
          className="flex items-center gap-3 px-12 py-4 bg-neutral text-white rounded-2xl font-bold transition-all hover:bg-neutral hover:scale-[1.02] active:scale-95 shadow-xl shadow-neutral/20 cursor-pointer"
        >
          Reset Game
        </button>

        {/* Win Modal */}
        {won && (
          <div className="pop fixed inset-0 flex items-center justify-center bg-neutral/40 backdrop-blur-md z-50 p-6">
            <div className="glass-panel p-16 rounded-[3rem] flex flex-col items-center gap-10 max-w-sm w-full text-center border-primary/20">
              <div className="text-8xl">✨</div>
              <div className="space-y-3">
                <h2 className="text-5xl title-serif text-neutral">
                  Flux Achieved!
                </h2>
                <div className="flex flex-col items-center gap-1">
                  <p className="text-primary text-2xl font-black">
                    Score: {currentScore}
                  </p>
                  <p className="text-secondary font-medium italic">
                    Completed in {moves} moves & {formatTime(timer)}
                  </p>
                </div>
              </div>
              <button
                onClick={initializeGame}
                className="w-full py-5 bg-primary text-white rounded-2xl font-black text-xl transition-all shadow-2xl shadow-primary/30 active:scale-95 uppercase tracking-widest"
              >
                Replay
              </button>
            </div>
          </div>
        )}
      </div>

      {/* High Scores Sidebar */}
      <div
        className={`w-full lg:w-80 shrink-0 lg:sticky lg:top-12 transition-all duration-1000 order-2 lg:order-2 ${highScores.length > 0 ? "opacity-100 translate-x-0" : "opacity-0 translate-x-10"}`}
      >
        <div className="space-y-6">
          <div className="space-y-1">
            <h3 className="text-2xl title-serif text-neutral">Top Sessions</h3>
            <p className="text-secondary text-xs font-bold uppercase tracking-widest px-1">
              Your Best Performances
            </p>
          </div>

          <div className="glass-panel rounded-3xl overflow-hidden border-secondary/10 divide-y divide-secondary/5">
            {highScores.length > 0 ? (
              highScores.map((s, i) => (
                <div
                  key={i}
                  className="group flex flex-col p-5 hover:bg-primary/5 transition-all duration-500"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary font-black text-xs">
                        {i + 1}
                      </span>
                      <span className="text-neutral font-black text-sm">
                        {s.grid}x{s.grid} Grid
                      </span>
                    </div>
                    <span className="text-primary font-black text-lg group-hover:scale-110 transition-transform">
                      {s.score}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-tighter text-secondary">
                    <div className="flex flex-col">
                      <span>Moves</span>
                      <span className="text-neutral">{s.moves}</span>
                    </div>
                    <div className="flex flex-col">
                      <span>Time</span>
                      <span className="text-neutral">{formatTime(s.time)}</span>
                    </div>
                    <div className="flex flex-col ml-auto text-right">
                      <span>Date</span>
                      <span className="text-neutral">{s.date}</span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-secondary/40 italic text-sm">
                Complete a game to see your top sessions here
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Memory;
