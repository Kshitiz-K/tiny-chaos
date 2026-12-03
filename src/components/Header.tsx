import { Dices, Heart } from 'lucide-react';
import { motion } from 'framer-motion';
import { SearchBar } from './SearchBar';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenRandom: () => void;
  showFavoritesOnly: boolean;
  onToggleFavoritesOnly: () => void;
  favoritesCount: number;
  totalPrograms: number;
  onResetHome: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  onOpenRandom,
  showFavoritesOnly,
  onToggleFavoritesOnly,
  favoritesCount,
  totalPrograms,
  onResetHome,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-white/25 bg-[#2dd8da]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        {/* Poki-inspired crisp white brand tile */}
        <button
          type="button"
          onClick={onResetHome}
          className="group flex cursor-pointer items-center gap-2.5 rounded-2xl bg-white px-3.5 py-2 shadow-[0_5px_0_rgba(8,114,124,0.22)] transition hover:-translate-y-0.5 active:translate-y-0"
          title="TinyChaos Home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 via-amber-400 to-cyan-400 text-white shadow-inner transition-transform duration-300 group-hover:rotate-12">
            <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
              <circle cx="16" cy="16" r="11" fill="white" fillOpacity="0.22" />
              <path
                d="M17.5 6L10.5 17.2H16L14.5 26L21.5 14.8H16L17.5 6Z"
                fill="white"
                stroke="white"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <div className="text-left leading-none">
            <span className="font-display block text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
              Tiny
              <span className="bg-gradient-to-r from-fuchsia-600 via-orange-500 to-amber-500 bg-clip-text text-transparent">
                Chaos
              </span>
            </span>
            <span className="block text-[10px] font-extrabold uppercase tracking-wider text-teal-600">
              {totalPrograms} Mini-Experiences
            </span>
          </div>
        </button>

        {/* Search Bar */}
        <div className="order-3 w-full md:order-2 md:flex-1 md:px-4">
          <div className="mx-auto flex justify-center">
            <SearchBar value={searchQuery} onChange={onSearchChange} />
          </div>
        </div>

        {/* Action Buttons: Favorites & Random */}
        <div className="order-2 flex items-center gap-2.5 md:order-3">
          <button
            type="button"
            onClick={onToggleFavoritesOnly}
            aria-pressed={showFavoritesOnly}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-2xl px-3.5 py-2.5 text-sm font-extrabold shadow-[0_5px_0_rgba(8,114,124,0.2)] transition hover:-translate-y-0.5 active:translate-y-0 ${
              showFavoritesOnly
                ? 'bg-rose-500 text-white'
                : 'bg-white text-slate-700 hover:text-rose-500'
            }`}
            title="Filter by Favorites"
          >
            <Heart
              className={`h-4 w-4 ${
                showFavoritesOnly || favoritesCount > 0 ? 'fill-current' : ''
              } ${showFavoritesOnly ? 'text-white' : 'text-rose-500'}`}
            />
            <span className="hidden sm:inline">Favorites</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-xs leading-none ${
                showFavoritesOnly
                  ? 'bg-white/25 text-white'
                  : 'bg-rose-100 text-rose-600'
              }`}
            >
              {favoritesCount}
            </span>
          </button>

          <motion.button
            type="button"
            whileHover={{ scale: 1.04, y: -2 }}
            whileTap={{ scale: 0.96, y: 1 }}
            onClick={onOpenRandom}
            className="group inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 via-yellow-300 to-orange-300 px-4 py-2.5 text-sm font-extrabold text-slate-900 shadow-[0_5px_0_#c27803] transition hover:brightness-105"
          >
            <Dices className="h-4 w-4 transition-transform duration-300 group-hover:rotate-45" />
            <span>Random</span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
