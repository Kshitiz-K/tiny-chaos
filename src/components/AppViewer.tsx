import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Dices,
  Heart,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORY_MAP } from '../lib/registry';
import { ErrorBoundary } from './ErrorBoundary';
import type { ProgramEntry } from '../types/program';

interface AppViewerProps {
  program: ProgramEntry | null;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onClose: () => void;
  onOpenRandom: () => void;
}

function ProgramLoadingScreen({ name }: { name: string }) {
  return (
    <div className="flex h-full min-h-[380px] flex-col items-center justify-center gap-4 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-950 p-6 text-white">
      <motion.div
        animate={{ rotate: [0, 15, -15, 0], scale: [1, 1.12, 1] }}
        transition={{ repeat: Infinity, duration: 1.2, ease: 'easeInOut' }}
        className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-pink-500 via-amber-400 to-cyan-400 shadow-lg"
      >
        <Sparkles className="h-8 w-8 text-white" />
      </motion.div>
      <div className="text-center">
        <p className="font-display text-xl font-bold">Loading {name}...</p>
        <p className="mt-1 text-xs font-semibold text-teal-200/80">
          Summoning fresh chaos just for you
        </p>
      </div>
    </div>
  );
}

export function AppViewer({
  program,
  isFavorite,
  onToggleFavorite,
  onClose,
  onOpenRandom,
}: AppViewerProps) {
  const [runKey, setRunKey] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setRunKey(0);
    setIsFullscreen(false);
  }, [program?.id]);

  useEffect(() => {
    if (!program) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (document.fullscreenElement) {
          void document.exitFullscreen();
        } else {
          onClose();
        }
      }
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
    };
  }, [program, onClose]);

  const handleRestart = useCallback(() => {
    setRunKey((prev) => prev + 1);
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    const el = modalRef.current;
    if (!el) return;

    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Fallback CSS expanded view when browser disallows native fullscreen
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  const category = program ? CATEGORY_MAP.get(program.category) : null;
  const LazyProgram = program?.LazyComponent;

  return (
    <AnimatePresence>
      {program && LazyProgram && (
        <motion.div
          key="viewer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2 backdrop-blur-md sm:p-5"
        >
          <motion.div
            ref={modalRef}
            key={program.id}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 18 }}
            transition={{ type: 'spring', damping: 24, stiffness: 320 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={program.name}
            className={`flex flex-col overflow-hidden bg-white shadow-2xl ${
              isFullscreen
                ? 'h-screen w-screen rounded-none'
                : 'h-[90vh] max-h-[820px] w-full max-w-5xl rounded-[28px] border-4 border-white/80'
            }`}
          >
            {/* Viewer Header */}
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 bg-white px-4 py-3 sm:px-5">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <img
                  src={program.thumbnail}
                  alt=""
                  className="h-10 w-10 shrink-0 rounded-xl object-cover shadow-sm"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display truncate text-lg font-bold text-slate-900 sm:text-xl">
                      {program.name}
                    </h2>
                    {category && (
                      <span
                        className="hidden shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold sm:inline-block"
                        style={{
                          backgroundColor: `${category.accent}1a`,
                          color: category.accent,
                        }}
                      >
                        {category.label}
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs font-semibold text-slate-500">
                    {program.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(program.id)}
                  title={isFavorite ? 'Remove from favorites' : 'Save to favorites'}
                  aria-label="Toggle favorite"
                  className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition ${
                    isFavorite
                      ? 'bg-rose-50 text-rose-500'
                      : 'bg-slate-100 text-slate-500 hover:bg-rose-50 hover:text-rose-500'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                </button>

                <button
                  type="button"
                  onClick={onOpenRandom}
                  title="Jump to another random program"
                  aria-label="Open random program"
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-amber-100 px-3 text-xs font-extrabold text-amber-900 transition hover:bg-amber-200"
                >
                  <Dices className="h-4 w-4" />
                  <span className="hidden sm:inline">Random</span>
                </button>

                {program.supportsRestart !== false && (
                  <button
                    type="button"
                    onClick={handleRestart}
                    title="Restart program"
                    aria-label="Restart program"
                    className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-xl bg-slate-100 px-3 text-xs font-extrabold text-slate-700 transition hover:bg-slate-200"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span className="hidden sm:inline">Restart</span>
                  </button>
                )}

                {program.supportsFullscreen !== false && (
                  <button
                    type="button"
                    onClick={() => void handleToggleFullscreen()}
                    title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition hover:bg-slate-200"
                  >
                    {isFullscreen ? (
                      <Minimize2 className="h-4 w-4" />
                    ) : (
                      <Maximize2 className="h-4 w-4" />
                    )}
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  title="Close program (Esc)"
                  aria-label="Close program"
                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-rose-500 text-white shadow-sm transition hover:bg-rose-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Isolated Interactive Program Area */}
            <div className="relative flex-1 overflow-auto bg-slate-950">
              <ErrorBoundary
                key={`${program.id}-${runKey}`}
                programName={program.name}
                onRetry={handleRestart}
              >
                <Suspense fallback={<ProgramLoadingScreen name={program.name} />}>
                  <LazyProgram key={runKey} onRequestRestart={handleRestart} />
                </Suspense>
              </ErrorBoundary>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
