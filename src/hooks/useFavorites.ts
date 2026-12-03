import { useCallback, useEffect, useState } from 'react';
import { readStorage, writeStorage } from '../lib/storage';

const FAVORITES_KEY = 'tinychaos:favorites:v1';

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() =>
    readStorage<string[]>(FAVORITES_KEY, []),
  );

  useEffect(() => {
    writeStorage(FAVORITES_KEY, favoriteIds);
  }, [favoriteIds]);

  const isFavorite = useCallback(
    (id: string) => favoriteIds.includes(id),
    [favoriteIds],
  );

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }, []);

  return {
    favoriteIds,
    isFavorite,
    toggleFavorite,
  };
}
