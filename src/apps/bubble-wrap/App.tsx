import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { RefreshCw, Sparkles } from 'lucide-react';
import { playBubblePop, playVictoryChime } from '../../lib/audio';
import { readStorage, writeStorage } from '../../lib/storage';

const BUBBLE_COUNT = 48;
const TOTAL_POPPED_KEY = 'tinychaos:bubbles-popped:v1';

interface BubbleState {
  popped: boolean;
  golden: boolean;
}

function createSheet(): BubbleState[] {
  return Array.from({ length: BUBBLE_COUNT }, () => ({
    popped: false,
    golden: Math.random() < 0.08,
  }));
}

export default function BubbleWrap() {
  const [bubbles, setBubbles] = useState<BubbleState[]>(createSheet);
  const [totalPopped, setTotalPopped] = useState<number>(() =>
    readStorage<number>(TOTAL_POPPED_KEY, 0),
  );
  const [endlessMode, setEndlessMode] = useState(true);
  const isPointerDownRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    writeStorage(TOTAL_POPPED_KEY, totalPopped);
  }, [totalPopped]);

  useEffect(() => {
    const handleUp = () => {
      isPointerDownRef.current = false;
    };
    window.addEventListener('pointerup', handleUp);
    return () => {
      window.removeEventListener('pointerup', handleUp);
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const popBubble = useCallback(
    (index: number) => {
      setBubbles((prev) => {
        const target = prev[index];
        if (!target || target.popped) return prev;

        if (target.golden) {
          playVictoryChime();
          setTotalPopped((t) => t + 5);
        } else {
          playBubblePop(0.85 + Math.random() * 0.45);
          setTotalPopped((t) => t + 1);
        }

        const next = [...prev];
        next[index] = { ...target, popped: true };
        return next;
      });

      if (endlessMode) {
        const timer = window.setTimeout(() => {
          setBubbles((prev) => {
            const next = [...prev];
            if (next[index]) {
              next[index] = {
                popped: false,
                golden: Math.random() < 0.08,
              };
            }
            return next;
          });
        }, 2600);
        timersRef.current.push(timer);
      }
    },
    [endlessMode],
  );

  const remaining = bubbles.filter((b) => !b.popped).length;

  return (
    <div className="flex h-full min-h-[480px] flex-col justify-between bg-gradient-to-br from-cyan-500 via-sky-500 to-teal-500 p-5 text-white select-none">
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950/25 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-100">
              Total Popped
            </p>
            <p className="font-display text-2xl font-bold leading-none tabular-nums">
              {totalPopped}
            </p>
          </div>
          <div className="h-8 w-px bg-white/20" />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-cyan-100">
              Unpopped
            </p>
            <p className="font-display text-2xl font-bold leading-none tabular-nums">
              {remaining}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEndlessMode((e) => !e)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition ${
              endlessMode
                ? 'bg-amber-300 text-slate-950 shadow'
                : 'bg-white/20 text-white hover:bg-white/30'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Auto-Reinflate {endlessMode ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setBubbles(createSheet())}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow transition hover:bg-cyan-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Fresh Sheet
          </button>
        </div>
      </div>

      {/* Bubble Grid */}
      <div className="mx-auto my-4 w-full max-w-2xl rounded-[32px] border-4 border-white/55 bg-white/20 p-4 shadow-2xl backdrop-blur-sm sm:p-6">
        <div className="grid grid-cols-6 gap-2.5 sm:grid-cols-8 sm:gap-3">
          {bubbles.map((bubble, idx) => (
            <motion.button
              key={idx}
              type="button"
              whileTap={!bubble.popped ? { scale: 0.78 } : undefined}
              onPointerDown={() => {
                isPointerDownRef.current = true;
                popBubble(idx);
              }}
              onPointerEnter={() => {
                if (isPointerDownRef.current) {
                  popBubble(idx);
                }
              }}
              aria-label={`Bubble ${idx + 1} ${bubble.popped ? 'popped' : 'ready'}`}
              className={`relative aspect-square w-full cursor-pointer rounded-full transition-all duration-150 focus:outline-none ${
                bubble.popped
                  ? 'scale-90 border-2 border-dashed border-white/40 bg-cyan-800/35 shadow-inner'
                  : bubble.golden
                    ? 'border-2 border-amber-100 bg-gradient-to-br from-amber-200 via-amber-400 to-orange-400 shadow-[0_6px_0_rgba(180,83,9,0.45),inset_0_4px_10px_rgba(255,255,255,0.9)] hover:scale-105'
                    : 'border-2 border-white/75 bg-gradient-to-br from-white/75 via-cyan-100/55 to-sky-300/45 shadow-[0_6px_0_rgba(8,145,178,0.35),inset_0_4px_10px_rgba(255,255,255,0.9)] hover:scale-105'
              }`}
            >
              {!bubble.popped && (
                <span className="pointer-events-none absolute top-[18%] left-[22%] h-[22%] w-[36%] -rotate-25 rounded-full bg-white/85" />
              )}
            </motion.button>
          ))}
        </div>
      </div>

      <p className="text-center text-xs font-bold text-cyan-50/90">
        Click or drag across bubbles! Golden bubbles award +5 pops.
      </p>
    </div>
  );
}
