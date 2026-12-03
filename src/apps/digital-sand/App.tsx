import { useEffect, useRef, useState } from 'react';
import { Eraser, Flame, Mountain, Palette, Sparkles, Trash2, Waves, X } from 'lucide-react';

type ElementType = 0 | 1 | 2 | 3 | 4 | 5;
// 0 = Empty, 1 = Sand, 2 = Water, 3 = Stone, 4 = Wood, 5 = Fire

const COLS = 160;
const ROWS = 104;

const PRESET_SAND_COLORS = [
  { name: 'Desert Gold', hex: '#f59e0b' },
  { name: 'Coral Punch', hex: '#fb7185' },
  { name: 'Hot Pink', hex: '#ec4899' },
  { name: 'Electric Violet', hex: '#8b5cf6' },
  { name: 'Sky Cyan', hex: '#06b6d4' },
  { name: 'Emerald Mint', hex: '#10b981' },
  { name: 'Neon Lime', hex: '#84cc16' },
  { name: 'Sunset Orange', hex: '#f97316' },
  { name: 'Frost White', hex: '#f8fafc' },
  { name: 'Obsidian', hex: '#64748b' },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) {
    return { r: 245, g: 158, b: 11 };
  }
  const value = parseInt(full, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
}

function rgbToHsl(r: number, g: number, b: number): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l: Math.round(l * 100) };

  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;

  return {
    h: Math.round((h / 6) * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

function hslToRgb(h: number, sNorm: number, lNorm: number): { r: number; g: number; b: number } {
  const c = (1 - Math.abs(2 * lNorm - 1)) * sNorm;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = lNorm - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];

  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s / 100, l / 100);
  const toHex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export default function DigitalSand() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gridRef = useRef<Uint8Array>(new Uint8Array(COLS * ROWS));
  const colorGridRef = useRef<Uint32Array>(new Uint32Array(COLS * ROWS));
  const fireLifeRef = useRef<Uint8Array>(new Uint8Array(COLS * ROWS));

  const brushRef = useRef<ElementType>(1);
  const brushSizeRef = useRef(3);
  const rainbowRef = useRef(true);
  const sandColorRef = useRef('#f59e0b');
  const fountainRef = useRef(false);
  const isDrawingRef = useRef(false);
  const lastCellRef = useRef<{ x: number; y: number } | null>(null);
  const hueRef = useRef(38);

  const [brush, setBrush] = useState<ElementType>(1);
  const [brushSize, setBrushSize] = useState(3);
  const [rainbow, setRainbow] = useState(true);
  const [sandColor, setSandColor] = useState('#f59e0b');
  const [hexInput, setHexInput] = useState('#f59e0b');
  const [showColorPanel, setShowColorPanel] = useState(false);
  const [fountain, setFountain] = useState(false);

  useEffect(() => {
    brushRef.current = brush;
  }, [brush]);

  useEffect(() => {
    brushSizeRef.current = brushSize;
  }, [brushSize]);

  useEffect(() => {
    rainbowRef.current = rainbow;
  }, [rainbow]);

  useEffect(() => {
    sandColorRef.current = sandColor;
    setHexInput(sandColor);
  }, [sandColor]);

  useEffect(() => {
    fountainRef.current = fountain;
  }, [fountain]);

  const selectCustomColor = (hex: string) => {
    setSandColor(hex);
    setRainbow(false);
    setBrush(1);
  };

  const currentRgb = hexToRgb(sandColor);
  const currentHsl = rgbToHsl(currentRgb.r, currentRgb.g, currentRgb.b);

  const packColor = (r: number, g: number, b: number) =>
    (255 << 24) | (b << 16) | (g << 8) | r;

  const hslToPacked = (h: number, s: number, l: number) => {
    const { r, g, b } = hslToRgb(h, s, l);
    return packColor(r, g, b);
  };

  const getColorForElement = (el: ElementType) => {
    switch (el) {
      case 1: {
        if (rainbowRef.current) {
          return hslToPacked(hueRef.current % 360, 0.88, 0.56 + (Math.random() - 0.5) * 0.08);
        }
        const { r, g, b } = hexToRgb(sandColorRef.current);
        const jitter = Math.round((Math.random() - 0.5) * 26);
        const clamp = (v: number) => Math.max(0, Math.min(255, v));
        return packColor(clamp(r + jitter), clamp(g + jitter), clamp(b + jitter));
      }
      case 2:
        return packColor(40, 175 + Math.floor(Math.random() * 40), 250);
      case 3: {
        const v = 110 + Math.floor(Math.random() * 35);
        return packColor(v, v + 5, v + 14);
      }
      case 4:
        return packColor(135 + Math.floor(Math.random() * 25), 82, 42);
      case 5:
        return packColor(255, 110 + Math.floor(Math.random() * 120), 20);
      default:
        return packColor(15, 23, 42);
    }
  };

  const paintCircle = (cx: number, cy: number, el: ElementType, radius: number) => {
    const grid = gridRef.current;
    const colors = colorGridRef.current;
    const fireLife = fireLifeRef.current;

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx * dx + dy * dy > radius * radius) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || x >= COLS || y < 0 || y >= ROWS) continue;
        const idx = y * COLS + x;
        if (el === 0 || grid[idx] === 0 || el === 3 || el === 4 || el === 5) {
          if (el === 1 || el === 2 || el === 5) {
            if (Math.random() > 0.72 && radius > 1) continue;
          }
          grid[idx] = el;
          colors[idx] = getColorForElement(el);
          fireLife[idx] = el === 5 ? 18 + Math.floor(Math.random() * 24) : 0;
        }
      }
    }
  };

  const clearSand = () => {
    gridRef.current.fill(0);
    colorGridRef.current.fill(packColor(15, 23, 42));
    fireLifeRef.current.fill(0);
  };

  // Seed a playful little bowl on first mount
  useEffect(() => {
    const grid = gridRef.current;
    const colors = colorGridRef.current;
    for (let x = 48; x <= 112; x++) {
      const y = 74 + Math.round(Math.pow((x - 80) / 32, 2) * 10);
      if (y >= 0 && y < ROWS) {
        const idx = y * COLS + x;
        grid[idx] = 3;
        colors[idx] = packColor(125, 135, 150);
        if (y + 1 < ROWS) {
          grid[(y + 1) * COLS + x] = 3;
          colors[(y + 1) * COLS + x] = packColor(100, 110, 125);
        }
      }
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const imageData = ctx.createImageData(COLS, ROWS);
    const buf32 = new Uint32Array(imageData.data.buffer);
    let rafId = 0;

    const swap = (a: number, b: number) => {
      const grid = gridRef.current;
      const colors = colorGridRef.current;
      const fireLife = fireLifeRef.current;

      const tg = grid[a];
      grid[a] = grid[b];
      grid[b] = tg;

      const tc = colors[a];
      colors[a] = colors[b];
      colors[b] = tc;

      const tf = fireLife[a];
      fireLife[a] = fireLife[b];
      fireLife[b] = tf;
    };

    const stepSimulation = () => {
      const grid = gridRef.current;
      const colors = colorGridRef.current;
      const fireLife = fireLifeRef.current;
      hueRef.current = (hueRef.current + 0.65) % 360;

      if (fountainRef.current) {
        paintCircle(Math.floor(COLS / 2) + Math.floor((Math.random() - 0.5) * 6), 4, 1, 2);
      }

      // Bottom-up scan for falling elements
      for (let y = ROWS - 1; y >= 0; y--) {
        const leftFirst = Math.random() < 0.5;
        for (let step = 0; step < COLS; step++) {
          const x = leftFirst ? step : COLS - 1 - step;
          const idx = y * COLS + x;
          const cell = grid[idx];
          if (cell === 0 || cell === 3 || cell === 4) continue;

          if (cell === 1) {
            // Sand falls straight or diagonally, sinking in water
            if (y + 1 < ROWS) {
              const below = (y + 1) * COLS + x;
              if (grid[below] === 0 || grid[below] === 2) {
                swap(idx, below);
                continue;
              }
              const dir = Math.random() < 0.5 ? -1 : 1;
              for (const d of [dir, -dir]) {
                const nx = x + d;
                if (nx >= 0 && nx < COLS) {
                  const diag = (y + 1) * COLS + nx;
                  if (grid[diag] === 0 || grid[diag] === 2) {
                    swap(idx, diag);
                    break;
                  }
                }
              }
            }
          } else if (cell === 2) {
            // Water falls down or flows sideways
            if (y + 1 < ROWS) {
              const below = (y + 1) * COLS + x;
              if (grid[below] === 0) {
                swap(idx, below);
                continue;
              }
            }
            const dir = Math.random() < 0.5 ? -1 : 1;
            let moved = false;
            for (const d of [dir, -dir]) {
              const nx = x + d;
              if (nx >= 0 && nx < COLS && y + 1 < ROWS) {
                const diag = (y + 1) * COLS + nx;
                if (grid[diag] === 0) {
                  swap(idx, diag);
                  moved = true;
                  break;
                }
              }
            }
            if (!moved) {
              for (const d of [dir, -dir]) {
                const nx = x + d;
                if (nx >= 0 && nx < COLS) {
                  const side = y * COLS + nx;
                  if (grid[side] === 0) {
                    swap(idx, side);
                    break;
                  }
                }
              }
            }
          } else if (cell === 5) {
            // Fire rises, flickers, ignites nearby wood, extinguishes near water
            if (fireLife[idx] <= 1) {
              grid[idx] = 0;
              fireLife[idx] = 0;
              continue;
            }
            fireLife[idx]--;
            colors[idx] = packColor(255, 70 + Math.floor(Math.random() * 155), 10);

            // Check neighbors for wood or water
            for (let ny = Math.max(0, y - 1); ny <= Math.min(ROWS - 1, y + 1); ny++) {
              for (let nx = Math.max(0, x - 1); nx <= Math.min(COLS - 1, x + 1); nx++) {
                const nIdx = ny * COLS + nx;
                if (grid[nIdx] === 2) {
                  grid[idx] = 0;
                  fireLife[idx] = 0;
                } else if (grid[nIdx] === 4 && Math.random() < 0.08) {
                  grid[nIdx] = 5;
                  fireLife[nIdx] = 28 + Math.floor(Math.random() * 20);
                }
              }
            }

            if (grid[idx] === 5 && y > 0 && Math.random() < 0.65) {
              const nx = Math.min(COLS - 1, Math.max(0, x + Math.floor((Math.random() - 0.5) * 3)));
              const above = (y - 1) * COLS + nx;
              if (grid[above] === 0) {
                swap(idx, above);
              }
            }
          }
        }
      }
    };

    const loop = () => {
      stepSimulation();

      const grid = gridRef.current;
      const colors = colorGridRef.current;
      const bg = packColor(15, 23, 42);
      for (let i = 0; i < grid.length; i++) {
        buf32[i] = grid[i] === 0 ? bg : colors[i];
      }
      ctx.putImageData(imageData, 0, 0);
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const toGridCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.floor(((e.clientX - rect.left) / rect.width) * COLS);
    const y = Math.floor(((e.clientY - rect.top) / rect.height) * ROWS);
    return {
      x: Math.max(0, Math.min(COLS - 1, x)),
      y: Math.max(0, Math.min(ROWS - 1, y)),
    };
  };

  const drawSegment = (a: { x: number; y: number }, b: { x: number; y: number }) => {
    const steps = Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y), 1);
    for (let i = 0; i <= steps; i++) {
      const gx = Math.round(a.x + ((b.x - a.x) * i) / steps);
      const gy = Math.round(a.y + ((b.y - a.y) * i) / steps);
      paintCircle(gx, gy, brushRef.current, brushSizeRef.current);
    }
  };

  return (
    <div className="flex h-full min-h-[480px] flex-col bg-slate-950 text-white">
      {/* Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 1, label: 'Sand', color: 'bg-amber-400 text-slate-950', icon: Sparkles },
              { id: 2, label: 'Water', color: 'bg-sky-400 text-slate-950', icon: Waves },
              { id: 3, label: 'Stone', color: 'bg-slate-400 text-slate-950', icon: Mountain },
              { id: 4, label: 'Wood', color: 'bg-amber-700 text-white', icon: Mountain },
              { id: 5, label: 'Fire', color: 'bg-orange-500 text-white', icon: Flame },
              { id: 0, label: 'Erase', color: 'bg-rose-500 text-white', icon: Eraser },
            ] as const
          ).map(({ id, label, color, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setBrush(id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
                brush === id
                  ? `${color} shadow ring-2 ring-white`
                  : 'bg-white/10 text-white/80 hover:bg-white/20'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-white/10 p-1">
            {[1, 3, 6].map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setBrushSize(sz)}
                className={`cursor-pointer rounded-lg px-2 py-1 text-xs font-bold ${
                  brushSize === sz ? 'bg-white text-slate-900' : 'text-white/75'
                }`}
              >
                {sz === 1 ? 'S' : sz === 3 ? 'M' : 'L'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowColorPanel((s) => !s)}
            aria-expanded={showColorPanel}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              showColorPanel
                ? 'bg-white text-slate-900 shadow ring-2 ring-teal-400'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <span
              className="h-3.5 w-3.5 rounded-full border border-white/70 shadow-sm"
              style={{
                background: rainbow
                  ? 'linear-gradient(135deg, #f43f5e, #f59e0b, #10b981, #06b6d4, #8b5cf6)'
                  : sandColor,
              }}
            />
            Colors
          </button>

          <button
            type="button"
            onClick={() => setFountain((f) => !f)}
            className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold ${
              fountain ? 'bg-emerald-400 text-slate-950' : 'bg-white/10 text-white/75'
            }`}
          >
            Pour {fountain ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={clearSand}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/80 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-rose-500"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Clear
          </button>
        </div>
      </div>

      {/* Quick Sand Color Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-slate-900/80 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
            Sand Color
          </span>

          <button
            type="button"
            onClick={() => {
              setRainbow(true);
              setBrush(1);
            }}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-extrabold transition ${
              rainbow
                ? 'bg-gradient-to-r from-pink-500 via-amber-400 to-cyan-400 text-slate-950 ring-2 ring-white'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            Rainbow
          </button>

          <div className="flex flex-wrap items-center gap-1.5">
            {PRESET_SAND_COLORS.map((swatch) => {
              const active = !rainbow && sandColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  title={swatch.name}
                  aria-label={`Select ${swatch.name} sand color`}
                  onClick={() => selectCustomColor(swatch.hex)}
                  className={`h-6 w-6 cursor-pointer rounded-full border-2 transition-transform hover:scale-110 ${
                    active ? 'scale-110 border-white ring-2 ring-teal-300' : 'border-white/30'
                  }`}
                  style={{ backgroundColor: swatch.hex }}
                />
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label
            title="Pick any color from color wheel"
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/10 px-2.5 py-1 text-xs font-bold text-white transition hover:bg-white/20"
          >
            <Palette className="h-3.5 w-3.5 text-teal-300" />
            <span>Custom</span>
            <input
              type="color"
              aria-label="Pick any sand color"
              value={sandColor}
              onChange={(e) => selectCustomColor(e.target.value)}
              className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent p-0"
            />
          </label>
        </div>
      </div>

      {/* Sand Canvas + Expandable Color Mixer Panel */}
      <div className="relative flex-1 overflow-hidden p-2">
        {showColorPanel && (
          <div className="absolute top-4 right-4 z-20 w-72 rounded-2xl border border-white/15 bg-slate-900/95 p-4 shadow-2xl backdrop-blur-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span
                  className="h-5 w-5 rounded-lg border border-white/40"
                  style={{ backgroundColor: sandColor }}
                />
                <h3 className="font-display text-sm font-bold text-white">Any-Color Mixer</h3>
              </div>
              <button
                type="button"
                aria-label="Close color panel"
                onClick={() => setShowColorPanel(false)}
                className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 space-y-3 text-xs font-bold">
              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Hue</span>
                  <span>{currentHsl.h}°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={359}
                  value={currentHsl.h}
                  onChange={(e) =>
                    selectCustomColor(
                      hslToHex(parseInt(e.target.value, 10), Math.max(currentHsl.s, 30), currentHsl.l),
                    )
                  }
                  className="h-2.5 w-full cursor-pointer appearance-none rounded-full"
                  style={{
                    background:
                      'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
                  }}
                />
              </label>

              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Saturation</span>
                  <span>{currentHsl.s}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={currentHsl.s}
                  onChange={(e) =>
                    selectCustomColor(
                      hslToHex(currentHsl.h, parseInt(e.target.value, 10), currentHsl.l),
                    )
                  }
                  className="w-full cursor-pointer accent-teal-400"
                />
              </label>

              <label className="block">
                <div className="mb-1 flex justify-between text-slate-300">
                  <span>Brightness</span>
                  <span>{currentHsl.l}%</span>
                </div>
                <input
                  type="range"
                  min={15}
                  max={92}
                  value={currentHsl.l}
                  onChange={(e) =>
                    selectCustomColor(
                      hslToHex(currentHsl.h, currentHsl.s, parseInt(e.target.value, 10)),
                    )
                  }
                  className="w-full cursor-pointer accent-amber-300"
                />
              </label>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  aria-label="Hex color code"
                  value={hexInput}
                  maxLength={7}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHexInput(val);
                    if (/^#[0-9a-fA-F]{6}$/.test(val)) {
                      selectCustomColor(val);
                    }
                  }}
                  className="w-24 rounded-xl border border-white/15 bg-slate-950 px-2.5 py-1.5 font-mono text-xs uppercase text-white outline-none focus:border-teal-400"
                />
                <label className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white hover:bg-white/20">
                  <Palette className="h-3.5 w-3.5 text-amber-300" />
                  Color Wheel
                  <input
                    type="color"
                    value={sandColor}
                    onChange={(e) => selectCustomColor(e.target.value)}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={COLS}
          height={ROWS}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            isDrawingRef.current = true;
            const cell = toGridCoords(e);
            lastCellRef.current = cell;
            paintCircle(cell.x, cell.y, brushRef.current, brushSizeRef.current);
          }}
          onPointerMove={(e) => {
            if (!isDrawingRef.current) return;
            const cell = toGridCoords(e);
            if (lastCellRef.current) {
              drawSegment(lastCellRef.current, cell);
            } else {
              paintCircle(cell.x, cell.y, brushRef.current, brushSizeRef.current);
            }
            lastCellRef.current = cell;
          }}
          onPointerUp={() => {
            isDrawingRef.current = false;
            lastCellRef.current = null;
          }}
          onPointerCancel={() => {
            isDrawingRef.current = false;
            lastCellRef.current = null;
          }}
          className="h-full w-full touch-none rounded-2xl border border-white/10 bg-slate-900"
          style={{ imageRendering: 'pixelated' }}
        />
      </div>
    </div>
  );
}
