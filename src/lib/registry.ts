import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { CategoryInfo, ProgramEntry, ProgramMeta, ProgramProps } from '../types/program';

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'camera',
    label: 'Camera & Face',
    fullName: 'Camera and Face Experiments',
    accent: '#ec4899',
    description: 'Webcam-powered face tracking and interactive mirror toys.',
  },
  {
    id: 'funny',
    label: 'Funny & Random',
    fullName: 'Funny and Random Programs',
    accent: '#f97316',
    description: 'Absurd buttons, chaotic generators, soundboards, and internet nostalgia.',
  },
  {
    id: 'visual',
    label: 'Visual Labs',
    fullName: 'Interactive Visual Experiments',
    accent: '#8b5cf6',
    description: 'Particle physics, digital sand, neon trails, and canvas toys.',
  },
  {
    id: 'games',
    label: 'Mini-Games',
    fullName: 'Mini-Games',
    accent: '#10b981',
    description: 'Quick arcade reflexes, high-score challenges, and bite-sized games.',
  },
  {
    id: 'sound',
    label: 'Sound & Music',
    fullName: 'Sound and Music Experiments',
    accent: '#3b82f6',
    description: 'Synthesizers, beat pads, and Web Audio experiments.',
  },
  {
    id: 'relaxing',
    label: 'Relax & Satisfying',
    fullName: 'Satisfying and Relaxing Programs',
    accent: '#06b6d4',
    description: 'Tactile bubble wrap, zen sand, and soothing visual loops.',
  },
  {
    id: 'tools',
    label: 'Useless Tools',
    fullName: 'Useless but Interesting Tools',
    accent: '#eab308',
    description: 'Playfully unnecessary utilities and quirky generators.',
  },
];

export const CATEGORY_MAP = new Map<string, CategoryInfo>(
  CATEGORIES.map((category) => [category.id, category]),
);

// Eagerly load ONLY lightweight metadata objects so hundreds of programs can be indexed without loading their code.
const metaModules = import.meta.glob<{ default: ProgramMeta }>('../apps/*/meta.ts', {
  eager: true,
});

// Lazily discover each app's main component so Vite splits every mini-program into its own on-demand chunk.
const appModules = import.meta.glob<{ default: ComponentType<ProgramProps> }>('../apps/*/App.tsx');

const lazyComponentCache = new Map<string, LazyExoticComponent<ComponentType<ProgramProps>>>();

function extractSlug(path: string): string | null {
  const match = path.match(/\.\.\/apps\/([^/]+)\/(meta\.ts|App\.tsx)$/);
  return match ? match[1] : null;
}

const appLoadersBySlug = new Map<string, () => Promise<{ default: ComponentType<ProgramProps> }>>();

for (const [path, loader] of Object.entries(appModules)) {
  const slug = extractSlug(path);
  if (slug) {
    appLoadersBySlug.set(slug, loader);
  }
}

function getLazyComponent(
  slug: string,
  loader: () => Promise<{ default: ComponentType<ProgramProps> }>,
): LazyExoticComponent<ComponentType<ProgramProps>> {
  const existing = lazyComponentCache.get(slug);
  if (existing) {
    return existing;
  }
  const created = lazy(loader);
  lazyComponentCache.set(slug, created);
  return created;
}

function discoverPrograms(): ProgramEntry[] {
  const entries: ProgramEntry[] = [];

  for (const [path, mod] of Object.entries(metaModules)) {
    const slug = extractSlug(path);
    if (!slug || !mod?.default) continue;

    const loader = appLoadersBySlug.get(slug);
    if (!loader) continue;

    const meta = mod.default;
    entries.push({
      ...meta,
      slug,
      supportsRestart: meta.supportsRestart ?? true,
      supportsFullscreen: meta.supportsFullscreen ?? true,
      LazyComponent: getLazyComponent(slug, loader),
    });
  }

  return entries.sort((a, b) => {
    const orderA = a.order ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.order ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) return orderA - orderB;
    return a.name.localeCompare(b.name);
  });
}

export const PROGRAMS: ProgramEntry[] = discoverPrograms();
