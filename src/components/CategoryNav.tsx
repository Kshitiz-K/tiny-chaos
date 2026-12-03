import type { ComponentType } from 'react';
import {
  Camera,
  Gamepad2,
  Laugh,
  Music,
  Shapes,
  Sparkles,
  Wand2,
  Wrench,
} from 'lucide-react';
import { CATEGORIES } from '../lib/registry';
import type { CategoryId } from '../types/program';

const CATEGORY_ICONS: Record<CategoryId, ComponentType<{ className?: string }>> = {
  camera: Camera,
  funny: Laugh,
  visual: Wand2,
  games: Gamepad2,
  sound: Music,
  relaxing: Sparkles,
  tools: Wrench,
};

interface CategoryNavProps {
  selectedCategory: CategoryId | 'all';
  onSelectCategory: (category: CategoryId | 'all') => void;
  countsByCategory: Record<string, number>;
  totalCount: number;
}

export function CategoryNav({
  selectedCategory,
  onSelectCategory,
  countsByCategory,
  totalCount,
}: CategoryNavProps) {
  return (
    <nav aria-label="Program categories" className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-4 sm:px-6">
      <div className="no-scrollbar flex w-full items-center gap-2 overflow-x-auto pb-2 lg:flex-wrap">
        <button
          type="button"
          onClick={() => onSelectCategory('all')}
          className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold transition ${
            selectedCategory === 'all'
              ? 'bg-white text-slate-900 shadow-[0_4px_0_rgba(8,114,124,0.24)]'
              : 'bg-white/45 text-slate-900/85 hover:bg-white/75'
          }`}
        >
          <Shapes className="h-4 w-4 text-teal-600" />
          <span>All Chaos</span>
          <span className="rounded-full bg-teal-100 px-2 py-0.5 text-xs text-teal-800">
            {totalCount}
          </span>
        </button>

        {CATEGORIES.map((category) => {
          const Icon = CATEGORY_ICONS[category.id];
          const count = countsByCategory[category.id] ?? 0;
          const isActive = selectedCategory === category.id;

          return (
            <button
              key={category.id}
              type="button"
              onClick={() => onSelectCategory(category.id)}
              className={`inline-flex shrink-0 cursor-pointer items-center gap-2 rounded-2xl px-4 py-2 text-sm font-extrabold transition ${
                isActive
                  ? 'bg-white text-slate-900 shadow-[0_4px_0_rgba(8,114,124,0.24)]'
                  : 'bg-white/45 text-slate-900/85 hover:bg-white/75'
              }`}
            >
              <span style={{ color: category.accent }}>
                <Icon className="h-4 w-4" />
              </span>
              <span>{category.label}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  count > 0
                    ? 'bg-slate-100 text-slate-700'
                    : 'bg-white/50 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
