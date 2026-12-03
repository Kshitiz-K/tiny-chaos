import { Camera, Heart, Play } from 'lucide-react';
import { motion } from 'framer-motion';
import { CATEGORY_MAP } from '../lib/registry';
import type { ProgramEntry } from '../types/program';

interface AppCardProps {
  program: ProgramEntry;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onOpen: (program: ProgramEntry) => void;
  index: number;
}

export function AppCard({
  program,
  isFavorite,
  onToggleFavorite,
  onOpen,
  index,
}: AppCardProps) {
  const category = CATEGORY_MAP.get(program.category);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.25) }}
      whileHover={{ y: -6, scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className="group relative flex flex-col rounded-[24px] bg-white p-2 tc-tile-shadow transition-shadow duration-200"
    >
      {/* Favorite toggle kept as sibling to avoid nested <button> */}
      <button
        type="button"
        onClick={() => onToggleFavorite(program.id)}
        aria-label={isFavorite ? `Remove ${program.name} from favorites` : `Save ${program.name} to favorites`}
        aria-pressed={isFavorite}
        className={`absolute top-4 right-4 z-10 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full shadow-md backdrop-blur-sm transition ${
          isFavorite
            ? 'bg-rose-500 text-white scale-105'
            : 'bg-white/85 text-slate-400 hover:bg-white hover:text-rose-500'
        }`}
      >
        <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
      </button>

      <button
        type="button"
        onClick={() => onOpen(program)}
        className="flex h-full w-full cursor-pointer flex-col text-left outline-none focus-visible:ring-4 focus-visible:ring-teal-300 rounded-[18px]"
      >
        {/* Thumbnail */}
        <div
          className="relative aspect-[4/3] w-full overflow-hidden rounded-[18px]"
          style={{ backgroundColor: program.accentColor }}
        >
          <img
            src={program.thumbnail}
            alt={program.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
          />

          {/* Camera permission notice pill */}
          {program.requiresCamera && (
            <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
              <Camera className="h-3 w-3 text-pink-300" />
              Camera
            </span>
          )}

          {/* Play hover pill */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-slate-950/0 transition-colors duration-200 group-hover:bg-slate-950/20">
            <span className="flex scale-75 items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-slate-900 opacity-0 shadow-lg transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
              <Play className="h-3.5 w-3.5 fill-teal-500 text-teal-500" />
              Play
            </span>
          </div>
        </div>

        {/* Metadata */}
        <div className="flex flex-1 flex-col justify-between px-2 pt-2.5 pb-1.5">
          <div>
            <h3 className="font-display text-base font-bold leading-tight text-slate-900 group-hover:text-teal-700">
              {program.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-xs font-semibold leading-snug text-slate-500">
              {program.description}
            </p>
          </div>

          <div className="mt-2.5 flex items-center justify-between">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-extrabold"
              style={{
                backgroundColor: `${category?.accent ?? program.accentColor}1a`,
                color: category?.accent ?? program.accentColor,
              }}
            >
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: category?.accent ?? program.accentColor }}
              />
              {category?.label ?? program.category}
            </span>
          </div>
        </div>
      </button>
    </motion.article>
  );
}
