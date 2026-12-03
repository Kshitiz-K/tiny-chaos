import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Volume2 } from 'lucide-react';
import { playMemeSound } from '../../lib/audio';
import type { MemeSoundId } from '../../lib/audio';

interface SoundPad {
  id: MemeSoundId;
  label: string;
  subtitle: string;
  keyHint: string;
  color: string;
}

const SOUND_PADS: SoundPad[] = [
  { id: 'vine-boom', label: 'DRAMATIC BOOM', subtitle: 'Instant eyebrow raise', keyHint: '1', color: 'from-rose-500 to-red-600' },
  { id: 'airhorn', label: 'MLG AIRHORN', subtitle: 'Maximum hype blast', keyHint: '2', color: 'from-amber-400 to-orange-500' },
  { id: 'sad-trombone', label: 'SAD TROMBONE', subtitle: 'Wah wah wah waaaah', keyHint: '3', color: 'from-sky-400 to-blue-600' },
  { id: 'ba-dum-tss', label: 'BA-DUM TSS', subtitle: 'Pun survival kit', keyHint: '4', color: 'from-emerald-400 to-teal-600' },
  { id: 'boing', label: 'CARTOON BOING', subtitle: 'Springy physics fail', keyHint: '5', color: 'from-fuchsia-500 to-purple-600' },
  { id: 'error-bonk', label: 'SYSTEM BONK', subtitle: 'Task failed successfully', keyHint: '6', color: 'from-indigo-400 to-violet-600' },
  { id: 'laser-pew', label: 'LASER PEW', subtitle: 'Space battle pew!', keyHint: '7', color: 'from-cyan-400 to-sky-600' },
  { id: 'level-up', label: 'LEVEL UP!', subtitle: '8-bit victory chime', keyHint: '8', color: 'from-lime-400 to-emerald-600' },
  { id: 'dramatic', label: 'DUN-DUN-DUUN', subtitle: 'Plot twist sting', keyHint: '9', color: 'from-pink-500 to-rose-600' },
  { id: 'quack', label: 'MYSTERY QUACK', subtitle: 'Unexpected duck', keyHint: '0', color: 'from-yellow-400 to-amber-500' },
  { id: 'oof-thud', label: 'CLASSIC THUD', subtitle: 'Gentle bonk energy', keyHint: 'Q', color: 'from-orange-500 to-red-500' },
  { id: 'cha-ching', label: 'CHA-CHING!', subtitle: 'Instant stonks bell', keyHint: 'W', color: 'from-teal-400 to-cyan-600' },
];

export default function MemeSoundboard() {
  const [activeIds, setActiveIds] = useState<Record<string, boolean>>({});
  const [totalPlayed, setTotalPlayed] = useState(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const triggerPad = useCallback((pad: SoundPad) => {
    const durationMs = playMemeSound(pad.id);
    setTotalPlayed((c) => c + 1);
    setActiveIds((prev) => ({ ...prev, [pad.id]: true }));

    const timer = window.setTimeout(() => {
      setActiveIds((prev) => ({ ...prev, [pad.id]: false }));
    }, Math.min(durationMs, 900));
    timersRef.current.push(timer);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toUpperCase();
      const pad = SOUND_PADS.find((p) => p.keyHint === key);
      if (pad) {
        triggerPad(pad);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [triggerPad]);

  const triggerChaosBurst = () => {
    const picked = [...SOUND_PADS].sort(() => Math.random() - 0.5).slice(0, 3);
    picked.forEach((pad, idx) => {
      const timer = window.setTimeout(() => triggerPad(pad), idx * 140);
      timersRef.current.push(timer);
    });
  };

  return (
    <div className="flex h-full min-h-[480px] flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950 p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-bold">Arcade Meme Pads</h3>
            <p className="text-xs text-slate-400">
              Tap any pad or press keyboard keys (1–9, 0, Q, W) • Played: {totalPlayed}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={triggerChaosBurst}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-2xl bg-gradient-to-r from-pink-500 to-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 shadow-lg transition hover:scale-105 active:scale-95"
        >
          <Flame className="h-4 w-4" />
          Chaos Combo!
        </button>
      </div>

      <div className="my-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {SOUND_PADS.map((pad) => {
          const isLit = Boolean(activeIds[pad.id]);
          return (
            <motion.button
              key={pad.id}
              type="button"
              whileHover={{ y: -3 }}
              whileTap={{ scale: 0.94, y: 2 }}
              onClick={() => triggerPad(pad)}
              className={`relative flex min-h-[104px] cursor-pointer flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${pad.color} p-3.5 text-left shadow-[0_6px_0_rgba(0,0,0,0.45)] transition ${
                isLit ? 'ring-4 ring-white brightness-125' : 'hover:brightness-110'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-slate-950/35 px-2 py-0.5 font-mono text-[11px] font-extrabold text-white">
                  {pad.keyHint}
                </span>
                {isLit && (
                  <span className="h-2.5 w-2.5 animate-ping rounded-full bg-white" />
                )}
              </div>
              <div>
                <p className="font-display text-sm font-bold leading-tight text-white drop-shadow sm:text-base">
                  {pad.label}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-white/85">
                  {pad.subtitle}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      <p className="text-center text-xs text-slate-400">
        100% synthesized via Web Audio API — instant zero-latency playback.
      </p>
    </div>
  );
}
