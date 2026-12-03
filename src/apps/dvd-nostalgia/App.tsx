import { useCallback, useEffect, useRef, useState } from 'react';
import { CornerDownRight, Pause, Play, Sparkles } from 'lucide-react';
import { playBubblePop, playVictoryChime } from '../../lib/audio';

const DVD_COLORS = [
  '#ec4899',
  '#38bdf8',
  '#fde047',
  '#4ade80',
  '#f97316',
  '#a855f7',
  '#2dd4bf',
];

export default function DvdNostalgia() {
  const stageRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  const posRef = useRef({ x: 40, y: 40 });
  const velRef = useRef({ vx: 2.6, vy: 2.2 });
  const speedRef = useRef(1);
  const pausedRef = useRef(false);
  const colorIdxRef = useRef(0);
  const sizeRef = useRef(128);

  const [bounces, setBounces] = useState(0);
  const [cornerHits, setCornerHits] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [logoWidth, setLogoWidth] = useState(128);
  const [color, setColor] = useState(DVD_COLORS[0]);
  const [cornerFlash, setCornerFlash] = useState(false);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    sizeRef.current = logoWidth;
  }, [logoWidth]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let rafId = 0;

    const tick = () => {
      const logo = logoRef.current;
      if (stage && logo && !pausedRef.current) {
        const stageW = stage.clientWidth;
        const stageH = stage.clientHeight;
        const w = logo.offsetWidth || sizeRef.current;
        const h = logo.offsetHeight || Math.round(sizeRef.current * 0.56);

        let { x, y } = posRef.current;
        let { vx, vy } = velRef.current;

        x += vx * speedRef.current;
        y += vy * speedRef.current;

        let hitX = false;
        let hitY = false;

        if (x <= 0) {
          x = 0;
          vx = Math.abs(vx);
          hitX = true;
        } else if (x + w >= stageW) {
          x = Math.max(0, stageW - w);
          vx = -Math.abs(vx);
          hitX = true;
        }

        if (y <= 0) {
          y = 0;
          vy = Math.abs(vy);
          hitY = true;
        } else if (y + h >= stageH) {
          y = Math.max(0, stageH - h);
          vy = -Math.abs(vy);
          hitY = true;
        }

        posRef.current = { x, y };
        velRef.current = { vx, vy };
        logo.style.transform = `translate3d(${x}px, ${y}px, 0)`;

        if (hitX || hitY) {
          colorIdxRef.current = (colorIdxRef.current + 1) % DVD_COLORS.length;
          setColor(DVD_COLORS[colorIdxRef.current]);
          setBounces((b) => b + 1);

          // Check near-exact corner hit
          const nearLeftOrRight = x <= 8 || x + w >= stageW - 8;
          const nearTopOrBottom = y <= 8 || y + h >= stageH - 8;
          if (nearLeftOrRight && nearTopOrBottom) {
            setCornerHits((c) => c + 1);
            setCornerFlash(true);
            playVictoryChime();
            window.setTimeout(() => setCornerFlash(false), 900);
          } else {
            playBubblePop(0.75);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const aimAtCorner = useCallback(() => {
    const stage = stageRef.current;
    const logo = logoRef.current;
    if (!stage || !logo) return;
    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    const w = logo.offsetWidth || sizeRef.current;
    const h = logo.offsetHeight || Math.round(sizeRef.current * 0.56);

    const maxX = Math.max(10, stageW - w);
    const maxY = Math.max(10, stageH - h);
    // Place on exact 45-degree-matched trajectory toward bottom-right corner
    const steps = 42;
    const dx = 2.6;
    const dy = 2.2;
    posRef.current = {
      x: Math.max(0, maxX - dx * steps * speedRef.current),
      y: Math.max(0, maxY - dy * steps * speedRef.current),
    };
    velRef.current = { vx: dx, vy: dy };
    setPaused(false);
  }, []);

  return (
    <div className="flex h-full min-h-[480px] flex-col bg-[#070b14] text-white">
      {/* CRT Screen */}
      <div
        ref={stageRef}
        className={`relative flex-1 overflow-hidden border-b border-white/10 transition-colors duration-300 ${
          cornerFlash ? 'bg-amber-400/20' : 'bg-[#070b14]'
        }`}
      >
        {/* Stats Overlay */}
        <div className="pointer-events-none absolute top-4 left-4 z-10 flex flex-wrap gap-2">
          <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold backdrop-blur-md">
            Wall Bounces: {bounces}
          </span>
          <span className="rounded-full bg-amber-400/20 px-3 py-1 text-xs font-extrabold text-amber-300 backdrop-blur-md">
            Corner Hits: {cornerHits}
          </span>
        </div>

        {cornerFlash && (
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="inline-flex items-center gap-2 rounded-3xl bg-amber-300 px-6 py-3 font-display text-2xl font-bold text-slate-950 shadow-2xl">
              <Sparkles className="h-6 w-6" />
              CORNER HIT!!
            </div>
          </div>
        )}

        {/* Moving DVD Logo */}
        <div
          ref={logoRef}
          style={{ width: `${logoWidth}px`, color }}
          className="absolute top-0 left-0 select-none will-change-transform"
        >
          <svg viewBox="0 0 180 96" className="h-auto w-full drop-shadow-[0_0_16px_currentColor]">
            <text
              x="90"
              y="52"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="Arial Black, Impact, sans-serif"
              fontWeight="900"
              fontStyle="italic"
              fontSize="48"
              letterSpacing="-1"
            >
              DVD
            </text>
            <ellipse cx="90" cy="72" rx="68" ry="12" fill="currentColor" />
            <ellipse cx="90" cy="72" rx="22" ry="4" fill="#070b14" />
            <text
              x="90"
              y="91"
              textAnchor="middle"
              fill="currentColor"
              fontFamily="sans-serif"
              fontWeight="800"
              fontSize="11"
              letterSpacing="5"
            >
              VIDEO
            </text>
          </svg>
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-slate-200"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            {paused ? 'Resume' : 'Pause'}
          </button>

          <button
            type="button"
            onClick={aimAtCorner}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 transition hover:bg-amber-300"
          >
            <CornerDownRight className="h-3.5 w-3.5" />
            Align Corner Hit
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
          <label className="flex items-center gap-2">
            <span>Speed {speed.toFixed(1)}x</span>
            <input
              type="range"
              min="0.5"
              max="4"
              step="0.5"
              value={speed}
              onChange={(e) => setSpeed(parseFloat(e.target.value))}
              className="w-24 accent-pink-500"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>Size</span>
            <input
              type="range"
              min="80"
              max="200"
              step="10"
              value={logoWidth}
              onChange={(e) => setLogoWidth(parseInt(e.target.value, 10))}
              className="w-24 accent-sky-400"
            />
          </label>
        </div>
      </div>
    </div>
  );
}
