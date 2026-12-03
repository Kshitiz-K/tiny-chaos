import { useCallback, useEffect, useRef, useState } from 'react';
import { Award, RotateCcw, Timer, Zap } from 'lucide-react';
import { playBubblePop, playFailBuzz, playVictoryChime } from '../../lib/audio';
import { readStorage, writeStorage } from '../../lib/storage';

type Phase = 'idle' | 'waiting' | 'go' | 'too-early' | 'result';

const BEST_SCORE_KEY = 'tinychaos:reaction-best:v1';

function getRankLabel(ms: number): string {
  if (ms < 180) return 'Superhuman Laser!';
  if (ms < 230) return 'Ninja Reflexes!';
  if (ms < 290) return 'Caffeine Powered!';
  if (ms < 370) return 'Solid Human Speed';
  return 'Chill Sunday Vibes';
}

export default function ReactionTester() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [lastMs, setLastMs] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([]);
  const [bestMs, setBestMs] = useState<number | null>(() =>
    readStorage<number | null>(BEST_SCORE_KEY, null),
  );

  const timeoutRef = useRef<number | null>(null);
  const goTimeRef = useRef<number>(0);

  const clearWaitTimer = useCallback(() => {
    if (timeoutRef.current !== null) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => clearWaitTimer();
  }, [clearWaitTimer]);

  const startRound = useCallback(() => {
    clearWaitTimer();
    setPhase('waiting');
    const delay = 1400 + Math.random() * 2800;
    timeoutRef.current = window.setTimeout(() => {
      goTimeRef.current = performance.now();
      setPhase('go');
      playBubblePop(1.5);
    }, delay);
  }, [clearWaitTimer]);

  const handleTrigger = useCallback(() => {
    if (phase === 'idle' || phase === 'result' || phase === 'too-early') {
      startRound();
      return;
    }

    if (phase === 'waiting') {
      clearWaitTimer();
      setPhase('too-early');
      playFailBuzz();
      return;
    }

    if (phase === 'go') {
      const elapsed = Math.max(1, Math.round(performance.now() - goTimeRef.current));
      setLastMs(elapsed);
      setPhase('result');
      setHistory((prev) => [elapsed, ...prev].slice(0, 5));

      if (bestMs === null || elapsed < bestMs) {
        setBestMs(elapsed);
        writeStorage(BEST_SCORE_KEY, elapsed);
        playVictoryChime();
      } else {
        playBubblePop(1.1);
      }
    }
  }, [phase, startRound, clearWaitTimer, bestMs]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        handleTrigger();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleTrigger]);

  const averageMs =
    history.length > 0
      ? Math.round(history.reduce((sum, v) => sum + v, 0) / history.length)
      : null;

  const surfaceClass =
    phase === 'waiting'
      ? 'bg-gradient-to-br from-rose-600 to-red-700'
      : phase === 'go'
        ? 'bg-gradient-to-br from-emerald-400 to-green-500 text-slate-950'
        : phase === 'too-early'
          ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950'
          : 'bg-gradient-to-br from-sky-600 via-indigo-700 to-slate-900 text-white';

  return (
    <div className="flex h-full min-h-[480px] flex-col bg-slate-950 text-white">
      {/* Main Clickable Stage */}
      <button
        type="button"
        onPointerDown={handleTrigger}
        className={`flex flex-1 cursor-pointer flex-col items-center justify-center gap-4 p-8 text-center transition-colors duration-100 select-none focus:outline-none ${surfaceClass}`}
      >
        {phase === 'idle' && (
          <>
            <Zap className="h-16 w-16 text-amber-300" />
            <h3 className="font-display text-3xl font-bold sm:text-4xl">
              Reaction Speed Test
            </h3>
            <p className="max-w-md text-sm font-semibold opacity-90 sm:text-base">
              Click anywhere (or press Spacebar) to begin. Wait for the screen to turn{' '}
              <span className="font-extrabold text-emerald-300">GREEN</span>, then react instantly!
            </p>
            <span className="mt-2 rounded-2xl bg-white px-6 py-2.5 text-sm font-extrabold text-slate-900 shadow-lg">
              Click to Start
            </span>
          </>
        )}

        {phase === 'waiting' && (
          <>
            <Timer className="h-16 w-16 animate-pulse text-white" />
            <h3 className="font-display text-4xl font-bold">Wait for green...</h3>
            <p className="text-sm font-bold text-white/80">Don&apos;t jump the gun!</p>
          </>
        )}

        {phase === 'go' && (
          <>
            <Zap className="h-20 w-20 animate-bounce text-slate-950" />
            <h3 className="font-display text-5xl font-bold tracking-tight">CLICK NOW!</h3>
          </>
        )}

        {phase === 'too-early' && (
          <>
            <RotateCcw className="h-14 w-14" />
            <h3 className="font-display text-3xl font-bold">Too Soon!</h3>
            <p className="text-sm font-bold">You clicked before green. Tap to try again.</p>
          </>
        )}

        {phase === 'result' && lastMs !== null && (
          <>
            <span className="rounded-full bg-white/15 px-4 py-1 text-xs font-extrabold uppercase tracking-wider">
              {getRankLabel(lastMs)}
            </span>
            <h3 className="font-display text-6xl font-bold tabular-nums">{lastMs} ms</h3>
            <p className="text-sm font-bold text-white/80">Tap anywhere or press Space to go again</p>
          </>
        )}
      </button>

      {/* Score Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-slate-900 px-5 py-3 text-xs font-bold">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-amber-300">
            <Award className="h-4 w-4" />
            Best: {bestMs !== null ? `${bestMs} ms` : '—'}
          </span>
          <span className="text-teal-300">
            Recent Avg ({history.length}): {averageMs !== null ? `${averageMs} ms` : '—'}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {history.map((score, i) => (
            <span key={`${score}-${i}`} className="rounded-lg bg-white/10 px-2 py-1 tabular-nums">
              {score}ms
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
