/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Timer, AlertCircle, Play, Star, Info, X } from 'lucide-react';

type Color = 'red' | 'green' | 'blue';
type GameState = 'MENU' | 'PLAYING' | 'GAME_OVER';

const COLORS: Color[] = ['red', 'green', 'blue'];
const GAME_DURATION = 30;

const MANTAB_MESSAGES = [
  "aldi's burger",
  "cempaka putih",
  "rotinya lembut",
  "dagingnya juicy luicy",
  "mahalini",
  "rizky febian",
  "bisa pesan online"
];

const COLOR_MAP = {
  red: 'bg-red-500 border-red-700',
  green: 'bg-green-500 border-green-700',
  blue: 'bg-blue-500 border-blue-700',
};

const KEY_MAP: Record<string, number> = {
  ArrowLeft: 0,
  a: 0,
  ArrowDown: 1,
  ArrowUp: 1,
  s: 1,
  ArrowRight: 2,
  d: 2,
};

type Block = { id: number; color: Color };

const AldisBurgerLogo = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 300 300" className={className} xmlns="http://www.w3.org/2000/svg">
    {/* Outer Circle */}
    <circle cx="150" cy="150" r="140" fill="none" stroke="#2A2A2E" strokeWidth="8" />
    
    <g transform="translate(10, -15) scale(1.4)">
      {/* Burger Top Bun */}
      <path d="M 45 80 C 45 25, 155 25, 155 80 Z" fill="none" stroke="#2A2A2E" strokeWidth="5.7" strokeLinejoin="round" />
      {/* Seeds */}
      <circle cx="80" cy="55" r="2.5" fill="#2A2A2E" />
      <circle cx="100" cy="48" r="2.5" fill="#2A2A2E" />
      <circle cx="120" cy="55" r="2.5" fill="#2A2A2E" />
      <circle cx="90" cy="65" r="2.5" fill="#2A2A2E" />
      <circle cx="110" cy="65" r="2.5" fill="#2A2A2E" />
      <circle cx="65" cy="68" r="2.5" fill="#2A2A2E" />
      <circle cx="135" cy="68" r="2.5" fill="#2A2A2E" />
      
      {/* Lettuce/Cheese Layer */}
      <path d="M 38 88 Q 55 88, 70 94 T 100 94 T 130 94 T 162 88 A 4 4 0 0 1 162 96 L 38 96 A 4 4 0 0 1 38 88 Z" fill="none" stroke="#2A2A2E" strokeWidth="5.7" strokeLinejoin="round" />
      
      {/* Meat Patty */}
      <path d="M 42 104 L 158 104 A 4 4 0 0 1 162 108 L 162 114 A 4 4 0 0 1 158 118 L 110 118 L 100 108 L 90 118 L 42 118 A 4 4 0 0 1 38 114 L 38 108 A 4 4 0 0 1 42 104 Z" fill="#2A2A2E" />
      
      {/* Bottom Bun */}
      <path d="M 45 126 L 155 126 A 12 12 0 0 1 143 138 L 57 138 A 12 12 0 0 1 45 126 Z" fill="none" stroke="#2A2A2E" strokeWidth="5.7" strokeLinejoin="round" />
    </g>
    
    {/* Text ALDI'S */}
    <text x="150" y="230" fontFamily="Georgia, serif" fontSize="54" fontWeight="900" fill="#2A2A2E" textAnchor="middle" letterSpacing="2">ALDI'S</text>
    
    {/* Text BURGER */}
    <text x="150" y="265" fontFamily="Georgia, serif" fontSize="24" fontWeight="900" fill="#2A2A2E" textAnchor="middle" letterSpacing="4">BURGER</text>
  </svg>
);

export default function App() {
  const [gameState, setGameState] = useState<GameState>('MENU');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(GAME_DURATION);
  const [isStunned, setIsStunned] = useState(false);
  const [isChopping, setIsChopping] = useState(false);
  const [showMantab, setShowMantab] = useState(false);
  const [mantabText, setMantabText] = useState("");
  const [combo, setCombo] = useState(0);
  const [actionTrigger, setActionTrigger] = useState(0);
  const [timeDelta, setTimeDelta] = useState<{value: number, id: number} | null>(null);
  const [buttonColors, setButtonColors] = useState<Color[]>(['red', 'green', 'blue']);
  const [showRules, setShowRules] = useState(false);
  const blockIdCounter = useRef(0);
  const timeDeltaIdCounter = useRef(0);
  const mantabTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const touchStartRef = useRef<{ x: number, y: number } | null>(null);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY
    };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || gameState !== 'PLAYING' || showRules || isStunned) return;

    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;

    const deltaX = touchEndX - touchStartRef.current.x;
    const deltaY = touchEndY - touchStartRef.current.y;

    const absX = Math.abs(deltaX);
    const absY = Math.abs(deltaY);

    const SWIPE_THRESHOLD = 30;

    if (Math.max(absX, absY) > SWIPE_THRESHOLD) {
      if (absX > absY) {
        // Horizontal swipe
        if (deltaX > 0) {
          // Swipe Right
          handleInput(buttonColors[2]);
        } else {
          // Swipe Left
          handleInput(buttonColors[0]);
        }
      } else {
        // Vertical swipe
        if (deltaY > 0) {
          // Swipe Down
          handleInput(buttonColors[1]);
        } else {
          // Swipe Up
          handleInput(buttonColors[1]);
        }
      }
    }
    touchStartRef.current = null;
  };

  const generateBlocks = (count: number): Block[] => {
    return Array.from({ length: count }, () => ({
      id: blockIdCounter.current++,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));
  };

  const startGame = () => {
    blockIdCounter.current = 0;
    timeDeltaIdCounter.current = 0;
    setBlocks(generateBlocks(15));
    setScore(0);
    setTimeLeft(GAME_DURATION);
    setIsStunned(false);
    setIsChopping(false);
    setShowMantab(false);
    setCombo(0);
    setTimeDelta(null);
    setButtonColors(['red', 'green', 'blue']);
    setGameState('PLAYING');
  };

  const handleInput = useCallback(
    (color: Color) => {
      if (gameState !== 'PLAYING' || isStunned || blocks.length === 0) return;

      const bottomBlock = blocks[0];
      if (color === bottomBlock.color) {
        // Correct hit
        setBlocks((prev) => [...prev.slice(1), generateBlocks(1)[0]]);
        setScore((prev) => prev + 1);
        setCombo((prev) => {
          const newCombo = prev + 1;
          if (newCombo % 10 === 0) {
            setTimeLeft((t) => t + 2);
            setTimeDelta({ value: 2, id: timeDeltaIdCounter.current++ });
          }
          return newCombo;
        });
        setActionTrigger((prev) => prev + 1);
        
        const randomText = MANTAB_MESSAGES[Math.floor(Math.random() * MANTAB_MESSAGES.length)];
        setMantabText(randomText.toUpperCase());
        
        setIsChopping(true);
        setShowMantab(true);
        if (mantabTimeoutRef.current) clearTimeout(mantabTimeoutRef.current);
        mantabTimeoutRef.current = setTimeout(() => setShowMantab(false), 300);
        setTimeout(() => setIsChopping(false), 100);
        
        setButtonColors(prev => {
          const newColors = [...prev];
          for (let i = newColors.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [newColors[i], newColors[j]] = [newColors[j], newColors[i]];
          }
          return newColors;
        });
      } else {
        // Wrong hit
        setIsStunned(true);
        setShowMantab(false);
        setCombo(0);
        setTimeLeft((prev) => prev - 1);
        setTimeDelta({ value: -1, id: timeDeltaIdCounter.current++ });
        setTimeout(() => setIsStunned(false), 500); // 0.5s stun
      }
    },
    [gameState, isStunned, blocks]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (showRules) return;
      
      if (gameState === 'MENU' || gameState === 'GAME_OVER') {
        if (e.code === 'Space') {
          startGame();
        }
        return;
      }

      const pos = KEY_MAP[e.key];
      if (pos !== undefined) {
        handleInput(buttonColors[pos]);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, handleInput, buttonColors, showRules]);

  useEffect(() => {
    if (gameState === 'PLAYING' && !showRules) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [gameState, showRules]);

  useEffect(() => {
    if (timeLeft <= 0 && gameState === 'PLAYING') {
      setGameState('GAME_OVER');
      setTimeLeft(0);
    }
  }, [timeLeft, gameState]);

  useEffect(() => {
    if (timeDelta) {
      const timer = setTimeout(() => {
        setTimeDelta(null);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeDelta]);

  return (
    <div 
      className="min-h-[100dvh] bg-yellow-400 flex flex-col items-center justify-center overflow-hidden font-sans select-none touch-manipulation"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-yellow-300 to-yellow-500"></div>
        {/* Sunburst effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200vw] h-[200vw] animate-[spin_60s_linear_infinite] opacity-10">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="absolute top-1/2 left-1/2 w-full h-16 bg-white origin-left"
              style={{ transform: `translateY(-50%) rotate(${i * 30}deg)` }}
            ></div>
          ))}
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto p-2 sm:p-4 flex flex-col h-[100dvh] max-h-[900px]">
        {/* Header */}
        <div className="flex justify-between items-start mb-4 sm:mb-8">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 bg-yellow-100/80 backdrop-blur p-3 sm:p-4 rounded-2xl border border-yellow-300 shadow-xl">
              <Trophy className="w-5 h-5 sm:w-6 sm:h-6 text-yellow-600" />
              <span className="text-xl sm:text-2xl font-black text-yellow-950 font-mono">{score}</span>
            </div>
            <button
              onClick={() => setShowRules(true)}
              className="bg-yellow-100/80 backdrop-blur p-2 sm:p-3 rounded-full border border-yellow-300 shadow-xl text-yellow-700 hover:text-yellow-900 hover:scale-105 transition-all w-fit"
              title="Cara Bermain"
            >
              <Info className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
          
          <div className="flex items-center gap-2 relative bg-yellow-100/80 backdrop-blur p-3 sm:p-4 rounded-2xl border border-yellow-300 shadow-xl">
            <Timer className="w-5 h-5 sm:w-6 sm:h-6 text-orange-500" />
            <span className={`text-xl sm:text-2xl font-black font-mono ${timeLeft <= 5 ? 'text-red-500 animate-pulse' : 'text-yellow-950'}`}>
              {timeLeft}s
            </span>
            <AnimatePresence>
              {timeDelta && (
                <motion.div
                  key={`timedelta-${timeDelta.id}`}
                  initial={{ opacity: 0, y: -10, scale: 0.5 }}
                  animate={{ opacity: 1, y: 20, scale: 1.2 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.8, ease: "easeOut" }}
                  className={`absolute top-full right-0 mt-1 font-black text-3xl sm:text-4xl font-mono drop-shadow-lg z-50 ${timeDelta.value > 0 ? 'text-emerald-500' : 'text-red-500'}`}
                >
                  {timeDelta.value > 0 ? `+${timeDelta.value}s` : `${timeDelta.value}s`}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Rules Modal */}
        <AnimatePresence>
          {showRules && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: 20 }}
                className="bg-yellow-50 rounded-3xl p-6 sm:p-8 max-w-sm w-full shadow-2xl border-4 border-yellow-400 relative max-h-[85vh] overflow-y-auto"
              >
                <h2 className="text-2xl sm:text-3xl font-black text-yellow-950 mb-4 uppercase tracking-tight text-center">Cara Bermain</h2>
                <div className="space-y-4 text-yellow-900 font-medium text-sm sm:text-base">
                  <p>🍔 <strong>Tujuan:</strong> Cocokkan warna blok paling bawah dengan menekan tombol yang benar!</p>
                  <p>🎨 <strong>Tantangan:</strong> Warna tombol akan <span className="text-red-500">d</span><span className="text-green-500">i</span><span className="text-blue-500">a</span><span className="text-red-500">c</span><span className="text-green-500">a</span><span className="text-blue-500">k</span> setiap kali kamu mencetak skor. Perhatikan warnanya, bukan posisinya!</p>
                  <p>⌨️ <strong>Kontrol:</strong> Gunakan tombol di layar, keyboard, atau <strong>Swipe/Geser</strong> di layar:</p>
                  <ul className="list-disc pl-5 space-y-1">
                    <li><strong>Kiri:</strong> Swipe Kiri, <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">A</kbd> atau <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">←</kbd></li>
                    <li><strong>Tengah:</strong> Swipe Bawah/Atas, <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">S</kbd> atau <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">↓</kbd></li>
                    <li><strong>Kanan:</strong> Swipe Kanan, <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">D</kbd> atau <kbd className="bg-yellow-200 px-1 rounded border border-yellow-400">→</kbd></li>
                  </ul>
                  <p>⏱️ <strong>Waktu:</strong> Kamu punya 30 detik. Setiap 10 kombo akan menambah +2 detik!</p>
                  <p>⚠️ <strong>Kesalahan:</strong> Salah tekan akan membuatmu pusing dan mengurangi 1 detik.</p>
                </div>

                <div className="flex flex-col items-center mt-8 mb-6">
                  <img 
                    src="/aldi-taher.jpg" 
                    alt="Aldi Taher" 
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-yellow-400 shadow-md mb-2"
                    referrerPolicy="no-referrer"
                  />
                  <p className="text-xs sm:text-sm font-bold text-yellow-800 uppercase tracking-widest text-center">Tribute to Aldi Taher & Aldi s Burger</p>
                </div>

                <button
                  onClick={() => setShowRules(false)}
                  className="w-full py-3 bg-yellow-500 text-yellow-950 font-black text-lg rounded-xl hover:bg-yellow-400 transition-colors uppercase tracking-wider shadow-md border-2 border-yellow-600"
                >
                  Mengerti!
                </button>

                <p className="text-center text-xs font-bold text-yellow-700 mt-4 tracking-wide">
                  made with passion by @dananjoy - 2026
                </p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Game Area */}
        <div className="flex-1 relative flex flex-col items-center justify-end pb-8 sm:pb-24 min-h-[300px]">
          {gameState === 'MENU' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center z-50"
            >
              <AldisBurgerLogo className="w-48 h-48 sm:w-64 sm:h-64 mb-6 sm:mb-8 drop-shadow-xl" />
              <p className="text-yellow-900 mb-10 sm:mb-12 font-black tracking-widest uppercase text-lg sm:text-xl drop-shadow-sm">THE GAME</p>
              
              <button
                onClick={startGame}
                className="group relative px-6 py-3 sm:px-8 sm:py-4 bg-yellow-500 text-yellow-950 font-black text-lg sm:text-xl rounded-full hover:scale-105 transition-transform flex items-center gap-2 uppercase tracking-wider shadow-lg border-2 border-yellow-600"
              >
                <Play className="w-5 h-5 sm:w-6 sm:h-6 fill-current" />
                Mulai Main
              </button>
              <p className="mt-6 text-yellow-700 text-sm sm:text-base font-mono font-bold animate-pulse">Tekan SPASI untuk mulai</p>
            </motion.div>
          )}

          {gameState === 'GAME_OVER' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 flex flex-col items-center justify-center z-50 bg-yellow-300/90 backdrop-blur-sm rounded-3xl py-12 sm:py-32 overflow-y-auto px-5 sm:px-8"
            >
              <div className="flex flex-col items-center mb-4 mt-auto">
                <img 
                  src="/aldi-taher.jpg" 
                  alt="Aldi Taher" 
                  className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-yellow-400 shadow-xl mb-2"
                  referrerPolicy="no-referrer"
                />
              </div>
              <h2 className="text-4xl sm:text-5xl font-black text-yellow-950 mb-2 tracking-tighter">WAKTU HABIS!</h2>
              <p className="text-yellow-800 mb-6 uppercase tracking-widest text-sm sm:text-base">Skor Akhir</p>
              <div className="text-7xl sm:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-br from-yellow-600 to-orange-600 mb-8 drop-shadow-lg font-mono">
                {score}
              </div>
              <button
                onClick={startGame}
                className="px-6 py-3 sm:px-8 sm:py-4 bg-yellow-500 text-yellow-950 font-black text-lg sm:text-xl rounded-full hover:scale-105 transition-transform uppercase tracking-wider shadow-lg border-2 border-yellow-600"
              >
                Main Lagi
              </button>
              <p className="mt-6 text-yellow-700 text-sm sm:text-base font-mono font-bold animate-pulse mb-auto">Tekan SPASI untuk mengulang</p>
            </motion.div>
          )}

          {/* Character and Blocks */}
          <div className={`relative w-full max-w-[280px] sm:max-w-[460px] h-[300px] sm:h-[400px] flex justify-center items-end ${gameState !== 'PLAYING' ? 'opacity-20 blur-sm' : ''}`}>
            
            {/* Chef */}
            <motion.div
              initial={{ x: 0, rotate: 0 }}
              animate={{ 
                x: isStunned ? [0, -10, 10, 0] : (isChopping ? 20 : 0),
                rotate: isStunned ? [-5, 5, -5, 0] : 0
              }}
              transition={{ duration: isStunned ? 0.4 : 0.1 }}
              className="absolute left-4 sm:left-8 bottom-0 z-20 flex flex-col items-center"
            >
              {/* Head */}
              <div className="w-20 h-20 sm:w-24 sm:h-24 bg-amber-400 rounded-full border-4 border-yellow-900 relative z-20">
                {/* Hair */}
                <div className="absolute -top-4 -left-2 w-24 sm:w-28 h-10 sm:h-12 bg-zinc-900 rounded-t-full rounded-b-lg border-4 border-yellow-900" style={{ borderRadius: '50% 50% 40% 40% / 60% 60% 40% 40%' }}>
                  {/* Hair texture/curls */}
                  <div className="absolute -top-1 left-3 w-5 h-5 sm:w-6 sm:h-6 bg-zinc-900 rounded-full border-t-2 border-yellow-900"></div>
                  <div className="absolute -top-2 left-8 sm:left-10 w-6 h-6 sm:w-8 sm:h-8 bg-zinc-900 rounded-full border-t-2 border-yellow-900"></div>
                  <div className="absolute -top-1 right-3 w-5 h-5 sm:w-6 sm:h-6 bg-zinc-900 rounded-full border-t-2 border-yellow-900"></div>
                </div>

                {/* Glasses Bridge */}
                <div className="absolute top-8 sm:top-10 left-1/2 -translate-x-1/2 w-5 sm:w-6 h-1.5 bg-yellow-400 border-y border-yellow-600 z-30"></div>

                {/* Left Lens */}
                <div className="absolute top-5 sm:top-6 -left-1 sm:left-0 w-8 h-8 sm:w-10 sm:h-10 bg-red-600 rounded-full border-[3px] border-yellow-400 shadow-inner z-30 flex items-center justify-center overflow-hidden">
                  <div className="absolute top-1 left-1 w-3 h-3 bg-white/40 rounded-full blur-[1px]"></div>
                  {isStunned && (
                    <>
                      <div className="absolute w-5 h-1.5 bg-yellow-900 rotate-45"></div>
                      <div className="absolute w-5 h-1.5 bg-yellow-900 -rotate-45"></div>
                    </>
                  )}
                </div>

                {/* Right Lens */}
                <div className="absolute top-5 sm:top-6 -right-1 sm:right-0 w-8 h-8 sm:w-10 sm:h-10 bg-red-600 rounded-full border-[3px] border-yellow-400 shadow-inner z-30 flex items-center justify-center overflow-hidden">
                  <div className="absolute top-1 left-1 w-3 h-3 bg-white/40 rounded-full blur-[1px]"></div>
                  {isStunned && (
                    <>
                      <div className="absolute w-5 h-1.5 bg-yellow-900 rotate-45"></div>
                      <div className="absolute w-5 h-1.5 bg-yellow-900 -rotate-45"></div>
                    </>
                  )}
                </div>

                {/* Mouth */}
                {isStunned ? (
                  <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-4 h-4 sm:w-5 sm:h-5 rounded-full border-4 border-yellow-900"></div>
                ) : (
                  <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 w-6 sm:w-8 h-1.5 bg-yellow-900 rounded-full"></div>
                )}
              </div>
              
              {/* Body (Jacket) */}
              <div className="w-16 sm:w-20 h-20 sm:h-24 bg-stone-600 border-4 border-yellow-900 rounded-t-xl relative mt-[-4px] z-10">
                {/* Jacket Zipper/Seam */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-full bg-stone-800"></div> 
                
                {/* Arm serving */}
                <motion.div 
                  initial={{ rotate: -20 }}
                  animate={{ rotate: isChopping && !isStunned ? 90 : -20 }}
                  transition={{ duration: 0.05 }}
                  className="absolute top-3 sm:top-4 left-8 sm:left-10 w-20 sm:w-24 h-5 sm:h-6 bg-stone-600 border-4 border-yellow-900 rounded-full origin-left z-30 flex items-center justify-end pr-1"
                >
                  <div className="w-3 h-3 sm:w-4 sm:h-4 bg-amber-400 rounded-full border-2 border-yellow-900"></div> {/* Hand */}
                </motion.div>
              </div>
              
              {/* Legs */}
              <div className="flex gap-1 sm:gap-2 mt-[-4px]">
                <div className="w-6 sm:w-8 h-10 sm:h-12 bg-zinc-800 border-4 border-yellow-900 rounded-b-md"></div>
                <div className="w-6 sm:w-8 h-10 sm:h-12 bg-zinc-800 border-4 border-yellow-900 rounded-b-md"></div>
              </div>
            </motion.div>

            {/* Burger Stack */}
            <div className="absolute right-4 sm:right-8 bottom-0 flex flex-col-reverse items-center z-10">
              <AnimatePresence mode="popLayout">
                {blocks.slice(0, 8).map((block) => (
                  <motion.div
                    key={block.id}
                    layout
                    initial={{ opacity: 0, y: -50 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: 100, rotate: 45, scale: 0.5 }}
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`w-24 sm:w-32 h-12 sm:h-16 mb-1 rounded-xl border-b-4 sm:border-b-8 shadow-lg flex flex-col items-center justify-center p-1 ${COLOR_MAP[block.color]}`}
                  >
                    {/* Burger Visuals inside the box */}
                    <div className="w-16 sm:w-20 h-3 sm:h-4 bg-amber-400 rounded-t-full border-2 border-amber-600 mb-[2px] relative">
                      <div className="absolute top-0.5 sm:top-1 left-1 sm:left-2 w-1 h-1 bg-amber-200 rounded-full"></div>
                      <div className="absolute top-0.5 sm:top-1 right-2 sm:right-3 w-1 h-1 bg-amber-200 rounded-full"></div>
                      <div className="absolute top-1 sm:top-2 left-4 sm:left-5 w-1 h-1 bg-amber-200 rounded-full"></div>
                    </div>
                    {block.color === 'red' && <div className="w-18 sm:w-22 h-2 sm:h-3 bg-amber-800 rounded-full border-2 border-amber-950 mb-[2px]"></div>}
                    {block.color === 'green' && <div className="w-18 sm:w-22 h-2 sm:h-3 bg-emerald-500 rounded-full border-2 border-emerald-700 mb-[2px]"></div>}
                    {block.color === 'blue' && <div className="w-18 sm:w-22 h-2 sm:h-3 bg-blue-200 rounded-sm border-2 border-blue-400 mb-[2px]"></div>}
                    <div className="w-16 sm:w-20 h-2 sm:h-3 bg-amber-400 rounded-b-full border-2 border-amber-600"></div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>

            {/* Stun Indicator */}
            <AnimatePresence>
              {isStunned && (
                <motion.div
                  initial={{ opacity: 0, scale: 0, y: 0 }}
                  animate={{ opacity: 1, scale: 1, y: -100 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40"
                >
                  <div className="bg-red-500 text-white font-black text-3xl px-6 py-2 rounded-xl border-4 border-red-700 shadow-2xl rotate-12 flex items-center gap-2">
                    <AlertCircle className="w-8 h-8" />
                    MISS!
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Mantab Indicator */}
            <AnimatePresence>
              {showMantab && !isStunned && (
                <motion.div
                  key={`mantab-${actionTrigger}`}
                  initial={{ opacity: 0, scale: 0, y: 0 }}
                  animate={{ opacity: 1, scale: 1, y: -80 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40"
                >
                  <div className="bg-emerald-500 text-white font-black text-xl sm:text-3xl px-4 sm:px-6 py-2 rounded-xl border-4 border-emerald-700 shadow-2xl -rotate-6 flex items-center gap-2 whitespace-nowrap">
                    <Star className="w-6 h-6 sm:w-8 sm:h-8 fill-current flex-shrink-0" />
                    {mantabText}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Combo Indicator */}
            <AnimatePresence>
              {combo > 5 && !isStunned && gameState === 'PLAYING' && (
                <motion.div
                  key={`combo-${combo}`}
                  initial={{ opacity: 0, scale: 0.5, x: 50 }}
                  animate={{ opacity: 1, scale: 1, x: 80 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-1/4 right-0 z-40"
                >
                  <div className="text-yellow-400 font-black text-4xl italic drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                    {combo}x
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Controls */}
        <div className={`grid grid-cols-3 gap-2 sm:gap-4 mt-auto pb-4 sm:pb-0 transition-opacity duration-300 ${gameState !== 'PLAYING' ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}>
          {[
            { label: 'BROTHER', keyLabel: 'A / ←' },
            { label: 'BIG\nBROTHER', keyLabel: 'S / ↓' },
            { label: 'GALLAGHER', keyLabel: 'D / →' }
          ].map((btn, idx) => {
            const color = buttonColors[idx];
            return (
              <button
                key={idx}
                onPointerDown={() => handleInput(color)}
                disabled={gameState !== 'PLAYING' || isStunned}
                className={`h-24 sm:h-32 rounded-2xl sm:rounded-3xl border-b-4 sm:border-b-8 active:border-b-0 active:translate-y-1 sm:active:translate-y-2 transition-all flex flex-col items-center justify-center gap-1 sm:gap-2
                  ${gameState !== 'PLAYING' || isStunned ? 'opacity-50 cursor-not-allowed' : 'hover:brightness-110 active:brightness-90'}
                  ${COLOR_MAP[color]} shadow-[0_0_20px_rgba(0,0,0,0.2)]`}
              >
                <span className="text-white font-black text-sm sm:text-xl tracking-widest leading-none text-center whitespace-pre-line">{btn.label}</span>
                <span className="text-white/80 font-mono text-[10px] sm:text-sm bg-black/20 px-2 sm:px-3 py-0.5 sm:py-1 rounded-full hidden sm:block">{btn.keyLabel}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

