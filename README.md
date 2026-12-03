# TinyChaos — Interactive Entertainment Playground

TinyChaos is a lightweight, Poki-inspired web playground of bite-sized interactive programs, visual experiments, mini-games, soundboards, and camera toys.

## Tech Stack

- **React + TypeScript + Vite**
- **Tailwind CSS v4**
- **Lucide Icons** & **Framer Motion**
- **MediaPipe Tasks Vision** (local WASM & Face Landmarker model for camera experiments)
- **HTML5 Canvas API**, **Web Audio API**, and **LocalStorage**

## Modular Plugin Architecture (100–500+ Programs Ready)

TinyChaos automatically discovers programs in `src/apps/*/meta.ts` and lazy-loads `src/apps/*/App.tsx` using Vite's `import.meta.glob()` in `src/lib/registry.ts`.

### How to Add a New Mini-Program

1. Create a folder under `src/apps/<your-app-id>/`.
2. Add `meta.ts` exporting a default `ProgramMeta` object (`id`, `name`, `description`, `category`, `thumbnail`, `accentColor`).
3. Add `App.tsx` exporting your default React component.
4. Add a matching thumbnail image under `public/thumbnails/<your-app-id>.svg`.

No edits to the homepage, router, or registry are needed — new programs appear automatically and are code-split into separate lazy chunks.

## Local Development

```bash
npm install
npm run dev
npm run build
```
