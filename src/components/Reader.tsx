import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookChunk } from '../lib/epubParser';
import { Trophy, ChevronUp, Star } from 'lucide-react';
import confetti from 'canvas-confetti';

interface ReaderProps {
  chunks: BookChunk[];
  user: any;
  onProgress: (words: number) => void;
  onOpenLeaderboard: () => void;
}

export default function Reader({ chunks, user, onProgress, onOpenLeaderboard }: ReaderProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [showLevelUp, setShowLevelUp] = useState(false);
  const prevLevelRef = useRef(user?.level || 1);

  useEffect(() => {
    if (user && user.level > prevLevelRef.current) {
      // Level up!
      setShowLevelUp(true);
      
      // Fire confetti
      const duration = 3000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 5,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#10b981', '#f59e0b', '#3b82f6']
        });
        confetti({
          particleCount: 5,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#10b981', '#f59e0b', '#3b82f6']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();

      setTimeout(() => {
        setShowLevelUp(false);
      }, 3500);
    }
    prevLevelRef.current = user?.level || 1;
  }, [user?.level]);

  const swipeConfidenceThreshold = 10000;
  const swipePower = (offset: number, velocity: number) => {
    return Math.abs(offset) * velocity;
  };

  const handleDragEnd = (e: any, { offset, velocity }: any) => {
    const swipe = swipePower(offset.y, velocity.y);

    if (swipe < -swipeConfidenceThreshold) {
      paginate(1);
    } else if (swipe > swipeConfidenceThreshold) {
      paginate(-1);
    }
  };

  const paginate = (newDirection: number) => {
    if (currentIndex + newDirection >= 0 && currentIndex + newDirection < chunks.length) {
      setDirection(newDirection);
      setCurrentIndex(currentIndex + newDirection);
      
      // If moving forward, add to progress
      if (newDirection > 0) {
        onProgress(chunks[currentIndex].wordCount);
      }
    }
  };

  const variants = {
    enter: (direction: number) => {
      return {
        y: direction > 0 ? 1000 : -1000,
        opacity: 0
      };
    },
    center: {
      zIndex: 1,
      y: 0,
      opacity: 1
    },
    exit: (direction: number) => {
      return {
        zIndex: 0,
        y: direction < 0 ? 1000 : -1000,
        opacity: 0
      };
    }
  };

  const progressPercentage = ((currentIndex + 1) / chunks.length) * 100;

  return (
    <div className="relative w-full h-full bg-zinc-950 text-zinc-100 overflow-hidden flex flex-col">
      {/* Header */}
      <div className="absolute top-0 left-0 right-0 z-20 p-6 flex justify-between items-start bg-gradient-to-b from-zinc-950 to-transparent pointer-events-none">
        <div className="flex-1 max-w-[200px] pointer-events-auto">
          {/* Smaller, more discrete progress bar */}
          <div className="flex items-center gap-3">
            <div className="h-1.5 flex-1 bg-zinc-800/80 rounded-full overflow-hidden shadow-inner">
              <div 
                className="h-full bg-emerald-500 transition-all duration-500 ease-out rounded-full shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
          </div>
          <div className="text-[10px] text-zinc-500 mt-2 font-mono uppercase tracking-widest flex gap-2 items-center">
            <span className="text-emerald-500 font-bold">LVL {user?.level || 1}</span>
            <span>•</span>
            <span>{currentIndex + 1} / {chunks.length}</span>
          </div>
        </div>
        <button 
          onClick={onOpenLeaderboard}
          className="ml-4 p-3 rounded-2xl bg-zinc-900/80 hover:bg-zinc-800 border border-zinc-800/50 transition-all pointer-events-auto shadow-lg backdrop-blur-sm group"
        >
          <Trophy className="w-5 h-5 text-yellow-500 group-hover:scale-110 transition-transform" />
        </button>
      </div>

      {/* Reader Area */}
      <div className="flex-1 relative flex items-center justify-center">
        <AnimatePresence initial={false} custom={direction}>
          <motion.div
            key={currentIndex}
            custom={direction}
            variants={variants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{
              y: { type: "spring", stiffness: 300, damping: 30 },
              opacity: { duration: 0.2 }
            }}
            drag="y"
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={1}
            onDragEnd={handleDragEnd}
            className="absolute w-full h-full flex items-center justify-center p-6 sm:p-12 cursor-grab active:cursor-grabbing"
          >
            <div className="max-w-xl w-full px-2">
              <p className="text-xl sm:text-2xl md:text-3xl font-serif leading-relaxed sm:leading-relaxed md:leading-relaxed text-zinc-200 whitespace-pre-wrap">
                {chunks[currentIndex]?.text}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Footer Hint */}
      <div className="absolute bottom-8 left-0 right-0 z-10 flex justify-center pointer-events-none opacity-50">
        <div className="flex flex-col items-center animate-bounce">
          <ChevronUp className="w-6 h-6" />
          <span className="text-xs uppercase tracking-widest mt-1">Swipe Up</span>
        </div>
      </div>

      {/* Level Up Overlay */}
      <AnimatePresence>
        {showLevelUp && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-zinc-950/80 backdrop-blur-sm pointer-events-none"
          >
            <div className="flex flex-col items-center text-center p-8 bg-zinc-900 border-2 border-emerald-500 rounded-3xl shadow-[0_0_50px_rgba(16,185,129,0.3)]">
              <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mb-4">
                <Star className="w-10 h-10 text-emerald-400 fill-emerald-400 animate-pulse" />
              </div>
              <h2 className="text-4xl font-black text-white mb-2 uppercase tracking-tight">Level Up!</h2>
              <p className="text-emerald-400 font-bold text-xl">You reached Level {user?.level}</p>
              <p className="text-zinc-400 mt-2 text-sm">Keep swiping to grow your brain!</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
