import { useEffect, useRef, useState } from 'react';
import { Sparkles, Star, Timer, Trash2, Wand2 } from 'lucide-react';

type BrushStyle = 'rainbow' | 'stars' | 'fireflies' | 'ribbon';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hue: number;
  life: number;
  maxLife: number;
  rotation: number;
  spin: number;
}

function formatElapsedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return String(minutes).padStart(2, '0') + ':' + String(seconds).padStart(2, '0');
}

export default function CursorMagic() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const styleRef = useRef<BrushStyle>('rainbow');
  const gravityRef = useRef(false);
  const autoDemoRef = useRef(true);
  const effectSizeRef = useRef(100);

  const [brushStyle, setBrushStyle] = useState<BrushStyle>('rainbow');
  const [gravityOn, setGravityOn] = useState(false);
  const [autoDemo, setAutoDemo] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [effectSize, setEffectSize] = useState(100);

  useEffect(() => {
    styleRef.current = brushStyle;
  }, [brushStyle]);

  useEffect(() => {
    gravityRef.current = gravityOn;
  }, [gravityOn]);

  useEffect(() => {
    autoDemoRef.current = autoDemo;
  }, [autoDemo]);

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setElapsedSeconds((elapsed) => elapsed + 1);
    }, 1000);
    return () => window.clearInterval(timerId);
  }, []);

  useEffect(() => {
    effectSizeRef.current = effectSize;
  }, [effectSize]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = container.clientWidth;
    let height = container.clientHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = container.clientWidth;
      height = container.clientHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const particles: Particle[] = [];
    const ribbonPoints: Array<{ x: number; y: number; hue: number; age: number }> = [];
    let hueTick = 0;
    let rafId = 0;

    const spawn = (x: number, y: number, count: number, burstSpeed = 2.6) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (0.4 + Math.random()) * burstSpeed;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          size: styleRef.current === 'stars' ? 5 + Math.random() * 7 : 3 + Math.random() * 6,
          hue: (hueTick + Math.random() * 45) % 360,
          life: 1,
          maxLife: 45 + Math.random() * 35,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.18,
        });
      }
    };

    const drawStar = (x: number, y: number, r: number, rot: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const outerA = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const innerA = outerA + Math.PI / 5;
        ctx.lineTo(Math.cos(outerA) * r, Math.sin(outerA) * r);
        ctx.lineTo(Math.cos(innerA) * (r * 0.45), Math.sin(innerA) * (r * 0.45));
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const handlePointerMove = (e: PointerEvent) => {
      autoDemoRef.current = false;
      setAutoDemo(false);
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      if (styleRef.current === 'ribbon') {
        ribbonPoints.push({ x, y, hue: hueTick, age: 1 });
      } else {
        spawn(x, y, styleRef.current === 'fireflies' ? 2 : 4, 2.2);
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      autoDemoRef.current = false;
      setAutoDemo(false);
      const rect = canvas.getBoundingClientRect();
      spawn(e.clientX - rect.left, e.clientY - rect.top, 26, 6.2);
    };

    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerdown', handlePointerDown);

    let t = 0;
    const render = () => {
      t += 0.035;
      hueTick = (hueTick + 2) % 360;

      ctx.fillStyle = 'rgba(13, 12, 34, 0.22)';
      ctx.fillRect(0, 0, width, height);

      if (autoDemoRef.current && width > 0 && height > 0) {
        const dx = width / 2 + Math.cos(t * 1.4) * (width * 0.26);
        const dy = height / 2 + Math.sin(t * 2.1) * (height * 0.22);
        if (styleRef.current === 'ribbon') {
          ribbonPoints.push({ x: dx, y: dy, hue: hueTick, age: 1 });
        } else {
          spawn(dx, dy, 3, 2.2);
        }
      }

      // Draw ribbon segments
      for (let i = ribbonPoints.length - 1; i >= 0; i--) {
        ribbonPoints[i].age -= 0.025;
        if (ribbonPoints[i].age <= 0) {
          ribbonPoints.splice(i, 1);
        }
      }
      if (ribbonPoints.length > 1) {
        for (let i = 1; i < ribbonPoints.length; i++) {
          const p0 = ribbonPoints[i - 1];
          const p1 = ribbonPoints[i];
          ctx.strokeStyle = `hsla(${p1.hue}, 95%, 65%, ${p1.age})`;
          ctx.lineWidth = Math.max(1, p1.age * 14 * (effectSizeRef.current / 100));
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Update & draw particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (gravityRef.current) {
          p.vy += 0.14;
        } else if (styleRef.current === 'fireflies') {
          p.vx += (Math.random() - 0.5) * 0.25;
          p.vy += (Math.random() - 0.5) * 0.25;
        }
        p.vx *= 0.985;
        p.vy *= 0.985;
        p.rotation += p.spin;
        p.life -= 1 / p.maxLife;

        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        ctx.fillStyle = `hsla(${p.hue}, 95%, 66%, ${p.life})`;
        ctx.shadowColor = `hsla(${p.hue}, 100%, 65%, 0.8)`;
        ctx.shadowBlur = 12;

        if (styleRef.current === 'stars') {
          drawStar(p.x, p.y, p.size * (effectSizeRef.current / 100) * p.life, p.rotation);
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.5, p.size * (effectSizeRef.current / 100) * p.life), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.shadowBlur = 0;

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (canvas && ctx) {
      ctx.fillStyle = '#0d0c22';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  };

  return (
    <div ref={containerRef} className="relative h-full min-h-[480px] w-full overflow-hidden bg-[#0d0c22]">
      <canvas ref={canvasRef} className="block h-full w-full touch-none cursor-crosshair" />

      <div className="pointer-events-none absolute top-4 left-4 max-w-[calc(100%-5rem)] truncate rounded-full bg-slate-950/60 px-3.5 py-1.5 text-xs font-bold text-white/85 backdrop-blur-md">
        Move cursor or tap anywhere for explosions
      </div>

      <div
        role="timer"
        aria-label="Elapsed play time"
        className="absolute top-4 right-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3.5 py-1.5 text-xs font-bold text-white/90 backdrop-blur-md"
      >
        <Timer className="h-3.5 w-3.5 text-cyan-300" />
        <span className="uppercase tracking-wide text-white/60">Time</span>
        <span className="font-mono tabular-nums">{formatElapsedTime(elapsedSeconds)}</span>
      </div>

      {/* Floating Tool Dock */}
      <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/15 bg-slate-950/70 p-2 backdrop-blur-md">
        {(
          [
            { id: 'rainbow', label: 'Dust', icon: Sparkles },
            { id: 'stars', label: 'Stars', icon: Star },
            { id: 'fireflies', label: 'Fireflies', icon: Wand2 },
            { id: 'ribbon', label: 'Ribbon', icon: Wand2 },
          ] as const
        ).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setBrushStyle(id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
              brushStyle === id
                ? 'bg-violet-500 text-white shadow'
                : 'bg-white/10 text-white/80 hover:bg-white/20'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}

        <label className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-1.5 text-xs font-extrabold text-white/85">
          <span>Size</span>
          <input
            type="range"
            aria-label="Effect size"
            min={50}
            max={200}
            step={10}
            value={effectSize}
            onChange={(e) => setEffectSize(parseInt(e.target.value, 10))}
            className="w-20 cursor-pointer accent-fuchsia-300"
          />
          <span className="w-9 text-right tabular-nums">{effectSize}%</span>
        </label>

        <button
          type="button"
          onClick={() => setGravityOn((g) => !g)}
          className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
            gravityOn ? 'bg-amber-400 text-slate-950' : 'bg-white/10 text-white/80 hover:bg-white/20'
          }`}
        >
          Gravity {gravityOn ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          onClick={() => setAutoDemo((a) => !a)}
          className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition ${
            autoDemo ? 'bg-cyan-400 text-slate-950' : 'bg-white/10 text-white/80 hover:bg-white/20'
          }`}
        >
          Auto {autoDemo ? 'ON' : 'OFF'}
        </button>

        <button
          type="button"
          onClick={clearCanvas}
          title="Clear canvas"
          className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-rose-500/80 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-rose-500"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Clear
        </button>
      </div>
    </div>
  );
}
