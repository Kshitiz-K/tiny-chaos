import { useCallback, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { AppGrid } from './components/AppGrid';
import { AppViewer } from './components/AppViewer';
import { CategoryNav } from './components/CategoryNav';
import { Header } from './components/Header';
import { useFavorites } from './hooks/useFavorites';
import { CATEGORY_MAP, PROGRAMS } from './lib/registry';
import type { CategoryId, ProgramEntry } from './types/program';

export function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | 'all'>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [activeProgram, setActiveProgram] = useState<ProgramEntry | null>(null);

  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  const countsByCategory = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const app of PROGRAMS) {
      counts[app.category] = (counts[app.category] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredPrograms = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return PROGRAMS.filter((app) => {
      if (showFavoritesOnly && !favoriteIds.includes(app.id)) {
        return false;
      }
      if (selectedCategory !== 'all' && app.category !== selectedCategory) {
        return false;
      }
      if (!query) return true;

      const haystack = [app.name, app.description, ...(app.tags ?? [])]
        .join(' ')
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [searchQuery, selectedCategory, showFavoritesOnly, favoriteIds]);

  const handleOpenRandom = useCallback(() => {
    const pool = filteredPrograms.length > 0 ? filteredPrograms : PROGRAMS;
    if (pool.length === 0) return;

    const candidates =
      pool.length > 1 && activeProgram
        ? pool.filter((item) => item.id !== activeProgram.id)
        : pool;

    const chosen = candidates[Math.floor(Math.random() * candidates.length)];
    if (chosen) {
      setActiveProgram(chosen);
    }
  }, [filteredPrograms, activeProgram]);

  const handleResetHome = useCallback(() => {
    setSearchQuery('');
    setSelectedCategory('all');
    setShowFavoritesOnly(false);
  }, []);

  const emptyReason = showFavoritesOnly
    ? 'favorites'
    : searchQuery.trim()
      ? 'search'
      : 'category';

  const activeCategoryInfo =
    selectedCategory === 'all' ? undefined : CATEGORY_MAP.get(selectedCategory);

  return (
    <div className="tc-bg-pattern flex min-h-screen w-full flex-col overflow-x-clip">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenRandom={handleOpenRandom}
        showFavoritesOnly={showFavoritesOnly}
        onToggleFavoritesOnly={() => setShowFavoritesOnly((prev) => !prev)}
        favoritesCount={favoriteIds.length}
        totalPrograms={PROGRAMS.length}
        onResetHome={handleResetHome}
      />

      <CategoryNav
        selectedCategory={selectedCategory}
        onSelectCategory={(category) => {
          setSelectedCategory(category);
          if (showFavoritesOnly) setShowFavoritesOnly(false);
        }}
        countsByCategory={countsByCategory}
        totalCount={PROGRAMS.length}
      />

      {/* Compact playful banner / status strip */}
      <div className="mx-auto mt-3 flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/40 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 backdrop-blur-sm">
          <Sparkles className="h-3.5 w-3.5 text-amber-600" />
          <span>
            {showFavoritesOnly
              ? `Showing ${filteredPrograms.length} favorite${filteredPrograms.length === 1 ? '' : 's'}`
              : activeCategoryInfo
                ? `${activeCategoryInfo.fullName} — ${activeCategoryInfo.description}`
                : 'Pick a tile for instant chaos — zero downloads, pure browser fun.'}
          </span>
        </div>
      </div>

      <main className="flex-1 pb-10">
        <AppGrid
          programs={filteredPrograms}
          isFavorite={isFavorite}
          onToggleFavorite={toggleFavorite}
          onOpenProgram={setActiveProgram}
          onResetFilters={handleResetHome}
          onOpenRandom={handleOpenRandom}
          emptyReason={emptyReason}
          categoryLabel={activeCategoryInfo?.label}
        />
      </main>

      <footer className="border-t border-white/25 bg-white/20 py-4 text-center text-xs font-bold text-slate-900/80 backdrop-blur-sm">
        TinyChaos Playground • Modular Web Experiments • Built to grow from 10 to 500+ interactive toys
      </footer>

      <AppViewer
        program={activeProgram}
        isFavorite={activeProgram ? isFavorite(activeProgram.id) : false}
        onToggleFavorite={toggleFavorite}
        onClose={() => setActiveProgram(null)}
        onOpenRandom={handleOpenRandom}
      />
    </div>
  );
}

export default App;
