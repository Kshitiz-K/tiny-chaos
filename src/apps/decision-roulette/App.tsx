import { useEffect, useRef, useState } from 'react';
import { Plus, RotateCw, Trash2 } from 'lucide-react';
import { playVictoryChime, playWheelTick } from '../../lib/audio';

const SLICE_COLORS = [
  '#ef4444',
  '#f59e0b',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#8b5cf6',
  '#ec4899',
  '#84cc16',
];

const PRESETS: Record<string, string[]> = {
  Chaos: ['Order Pizza', 'Take a Nap', 'Drink Water', '10 Squats', 'One More Episode', 'Dance Break'],
  Dinner: ['Tacos', 'Ramen', 'Burgers', 'Sushi', 'Pasta', 'Salad (jk?)'],
  Answer: ['YES!', 'NOPE', 'MAYBE', 'DO IT NOW', 'ASK LATER', '100%'],
};

export default function DecisionRoulette() {
  const [options, setOptions] = useState<string[]>(PRESETS.Chaos);
  const [newOption, setNewOption] = useState('');
  const [angle, setAngle] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);

  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const lastSliceRef = useRef(-1);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const spinWheel = () => {
    if (isSpinning || options.length < 2) return;
    setWinner(null);
    setIsSpinning(true);
    velocityRef.current = 0.34 + Math.random() * 0.22;

    const tick = () => {
      angleRef.current += velocityRef.current;
      velocityRef.current *= 0.985;
      setAngle(angleRef.current);

      const count = options.length;
      const sliceRad = (Math.PI * 2) / count;
      // Top pointer sits at -PI/2
      const normalized = (((-Math.PI / 2 - angleRef.current) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const currentSlice = Math.floor(normalized / sliceRad) % count;

      if (currentSlice !== lastSliceRef.current) {
        lastSliceRef.current = currentSlice;
        playWheelTick(Math.min(1, velocityRef.current * 4));
      }

      if (velocityRef.current > 0.0022) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setIsSpinning(false);
        setWinner(options[currentSlice]);
        playVictoryChime();
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const addOption = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newOption.trim();
    if (!trimmed || options.length >= 12) return;
    setOptions((prev) => [...prev, trimmed]);
    setNewOption('');
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) return;
    setOptions((prev) => prev.filter((_, i) => i !== index));
  };

  const sliceAngle = 360 / options.length;

  const describeArc = (idx: number) => {
    const startDeg = idx * sliceAngle;
    const endDeg = startDeg + sliceAngle;
    const startRad = (startDeg * Math.PI) / 180;
    const endRad = (endDeg * Math.PI) / 180;
    const r = 140;
    const x1 = 150 + r * Math.cos(startRad);
    const y1 = 150 + r * Math.sin(startRad);
    const x2 = 150 + r * Math.cos(endRad);
    const y2 = 150 + r * Math.sin(endRad);
    const largeArc = sliceAngle > 180 ? 1 : 0;
    return `M 150 150 L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
  };

  return (
    <div className="grid h-full min-h-[480px] grid-cols-1 gap-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-5 text-white lg:grid-cols-12">
      {/* Wheel Stage */}
      <div className="flex flex-col items-center justify-center gap-4 lg:col-span-7">
        <div className="relative flex items-center justify-center">
          {/* Top Pointer */}
          <div className="absolute -top-3 z-20 drop-shadow-lg">
            <svg width="34" height="36" viewBox="0 0 34 36">
              <path d="M4 4H30L17 32Z" fill="#fde047" stroke="#0f172a" strokeWidth="3" />
            </svg>
          </div>

          <svg
            width="310"
            height="310"
            viewBox="0 0 300 300"
            className="drop-shadow-[0_18px_35px_rgba(0,0,0,0.45)] sm:h-[340px] sm:w-[340px]"
            style={{ transform: `rotate(${(angle * 180) / Math.PI}deg)` }}
          >
            <circle cx="150" cy="150" r="146" fill="#0f172a" />
            {options.map((label, idx) => {
              const midDeg = idx * sliceAngle + sliceAngle / 2;
              return (
                <g key={`${label}-${idx}`}>
                  <path
                    d={describeArc(idx)}
                    fill={SLICE_COLORS[idx % SLICE_COLORS.length]}
                    stroke="#0f172a"
                    strokeWidth="2.5"
                  />
                  <g transform={`translate(150 150) rotate(${midDeg})`}>
                    <text
                      x="84"
                      y="4"
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize={options.length > 8 ? '10' : '12'}
                      fontWeight="800"
                      style={{ textShadow: '0 1px 3px rgba(0,0,0,0.65)' }}
                    >
                      {label.length > 14 ? `${label.slice(0, 13)}…` : label}
                    </text>
                  </g>
                </g>
              );
            })}
            <circle cx="150" cy="150" r="24" fill="#ffffff" stroke="#0f172a" strokeWidth="4" />
            <circle cx="150" cy="150" r="9" fill="#0f172a" />
          </svg>
        </div>

        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            disabled={isSpinning}
            onClick={spinWheel}
            className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-300 to-orange-400 px-7 py-3 font-display text-lg font-bold text-slate-950 shadow-[0_5px_0_#b45309] transition hover:brightness-105 active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCw className={`h-5 w-5 ${isSpinning ? 'animate-spin' : ''}`} />
            {isSpinning ? 'Spinning...' : 'SPIN THE WHEEL'}
          </button>

          {winner && (
            <div className="rounded-2xl border border-amber-300/40 bg-amber-300/15 px-5 py-2.5 text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-200">
                Fate Chose:
              </span>
              <p className="font-display text-2xl font-bold text-amber-300">{winner}</p>
            </div>
          )}
        </div>
      </div>

      {/* Options Editor */}
      <div className="flex flex-col justify-between rounded-3xl border border-white/10 bg-white/5 p-4 backdrop-blur-md lg:col-span-5">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-bold">Options ({options.length}/12)</h3>
            <div className="flex gap-1.5">
              {Object.keys(PRESETS).map((presetKey) => (
                <button
                  key={presetKey}
                  type="button"
                  disabled={isSpinning}
                  onClick={() => {
                    setOptions(PRESETS[presetKey]);
                    setWinner(null);
                  }}
                  className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1 text-xs font-bold hover:bg-white/20 disabled:opacity-50"
                >
                  {presetKey}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={addOption} className="mt-3 flex gap-2">
            <input
              type="text"
              value={newOption}
              onChange={(e) => setNewOption(e.target.value)}
              placeholder="Add an option..."
              maxLength={28}
              className="flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2 text-sm text-white placeholder:text-white/40 outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              disabled={!newOption.trim() || options.length >= 12}
              className="inline-flex cursor-pointer items-center gap-1 rounded-xl bg-teal-400 px-3 py-2 text-xs font-extrabold text-slate-950 hover:bg-teal-300 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </form>

          <ul className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
            {options.map((opt, idx) => (
              <li
                key={`${opt}-${idx}`}
                className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-sm font-semibold"
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: SLICE_COLORS[idx % SLICE_COLORS.length] }}
                  />
                  <span className="truncate">{opt}</span>
                </span>
                <button
                  type="button"
                  disabled={options.length <= 2 || isSpinning}
                  onClick={() => removeOption(idx)}
                  aria-label={`Remove ${opt}`}
                  className="cursor-pointer rounded-lg p-1 text-white/60 hover:bg-rose-500/20 hover:text-rose-300 disabled:opacity-30"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-3 text-xs text-white/50">Minimum 2 choices, maximum 12 slices.</p>
      </div>
    </div>
  );
}
