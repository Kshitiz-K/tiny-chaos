import { AnimatePresence } from 'framer-motion';
import { Dices, RotateCcw, Sparkles } from 'lucide-react';
import { AppCard } from './AppCard';
import type { ProgramEntry } from '../types/program';

interface AppGridProps {
  programs: ProgramEntry[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onOpenProgram: (program: ProgramEntry) => void;
  onResetFilters: () => void;
  onOpenRandom: () => void;
  emptyReason: 'search' | 'favorites' | 'category';
  categoryLabel?: string;
}

export function AppGrid({
  programs,
  isFavorite,
  onToggleFavorite,
  onOpenProgram,
  onResetFilters,
  onOpenRandom,
  emptyReason,
  categoryLabel,
}: AppGridProps) {
  if (programs.length === 0) {
    return (
      <div className="mx-auto mt-8 max-w-lg rounded-3xl bg-white/95 p-8 text-center shadow-[0_8px_0_rgba(8,114,124,0.2)]">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-600">
          <Sparkles className="h-7 w-7" />
        </div>
        <h2 className="font-display mt-4 text-2xl font-bold text-slate-900">
          {emptyReason === 'favorites'
            ? 'No favorite chaos saved yet!'
            : emptyReason === 'category'
              ? `${categoryLabel ?? 'This category'} is coming soon!`
              : 'No matching mini-programs found'}
        </h2>
        <p className="mt-2 text-sm font-semibold text-slate-500">
          {emptyReason === 'favorites'
            ? 'Tap the heart icon on any card to bookmark your favorite experiments here.'
            : emptyReason === 'category'
              ? 'TinyChaos is built for 100–500 mini-programs — new drops arrive right into src/apps/.'
              : 'Try another keyword or clear filters to explore all available programs.'}
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-teal-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-[0_4px_0_#0f766e] transition hover:bg-teal-400"
          >
            <RotateCcw className="h-4 w-4" />
            Show All Programs
          </button>
          <button
            type="button"
            onClick={onOpenRandom}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-amber-300 px-4 py-2.5 text-sm font-extrabold text-slate-900 shadow-[0_4px_0_#c27803] transition hover:bg-amber-200"
          >
            <Dices className="h-4 w-4" />
            Play Random
          </button>
        </div>
      </div>
    );
  }

  return (
    <section aria-label="Mini-programs" className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        <AnimatePresence mode="popLayout">
          {programs.map((program, index) => (
            <AppCard
              key={program.id}
              program={program}
              index={index}
              isFavorite={isFavorite(program.id)}
              onToggleFavorite={onToggleFavorite}
              onOpen={onOpenProgram}
            />
          ))}
        </AnimatePresence>
      </div>
    </section>
  );
}
