import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, Shuffle } from 'lucide-react';
import { playBubblePop } from '../../lib/audio';

type ExcuseCategory = 'all' | 'work' | 'late' | 'tech' | 'social';

interface ExcuseItem {
  text: string;
  category: Exclude<ExcuseCategory, 'all'>;
  believability: number;
}

const EXCUSES: ExcuseItem[] = [
  {
    text: 'My cat stepped on my router and somehow factory-reset my entire weekend.',
    category: 'tech',
    believability: 34,
  },
  {
    text: 'I got emotionally trapped inside a 45-minute video about how escalators work.',
    category: 'late',
    believability: 78,
  },
  {
    text: 'My smart fridge started updating its firmware and locked my breakfast inside.',
    category: 'late',
    believability: 19,
  },
  {
    text: 'I accidentally put my alarm on AM instead of PM, or PM instead of AM — time is a flat circle.',
    category: 'work',
    believability: 84,
  },
  {
    text: 'Git said there were 47 merge conflicts and I had to negotiate peace between two branches.',
    category: 'tech',
    believability: 91,
  },
  {
    text: 'A local squirrel stared at me with unfinished business and I had to wait it out.',
    category: 'late',
    believability: 14,
  },
  {
    text: 'My social battery dropped to 2% and entered low-power survival mode.',
    category: 'social',
    believability: 95,
  },
  {
    text: 'I started organizing one drawer and somehow ended up reorganizing my entire life.',
    category: 'work',
    believability: 67,
  },
  {
    text: 'My coffee spilled in slow motion and I tried to negotiate with gravity.',
    category: 'work',
    believability: 42,
  },
  {
    text: 'Chrome opened 92 tabs on its own and held my RAM hostage.',
    category: 'tech',
    believability: 88,
  },
  {
    text: 'I was on my way out the door when my couch whispered "just five more minutes."',
    category: 'social',
    believability: 73,
  },
  {
    text: 'I took a shortcut that turned into a scenic documentary about my neighborhood.',
    category: 'late',
    believability: 61,
  },
  {
    text: 'I forgot I already replied to your message entirely in my head.',
    category: 'social',
    believability: 97,
  },
  {
    text: 'A raccoon wearing a tiny invisible badge told me the meeting was rescheduled.',
    category: 'work',
    believability: 4,
  },
];

const CATEGORY_TABS: Array<{ id: ExcuseCategory; label: string }> = [
  { id: 'all', label: 'All Chaos' },
  { id: 'work', label: 'Work / School' },
  { id: 'late', label: 'Running Late' },
  { id: 'tech', label: 'Tech / Coding' },
  { id: 'social', label: 'Social' },
];

export default function RandomExcuseGenerator() {
  const [category, setCategory] = useState<ExcuseCategory>('all');
  const [current, setCurrent] = useState<ExcuseItem>(EXCUSES[0]);
  const [copied, setCopied] = useState(false);
  const [spinCount, setSpinCount] = useState(0);

  const pool =
    category === 'all' ? EXCUSES : EXCUSES.filter((item) => item.category === category);

  const generateExcuse = (nextCategory: ExcuseCategory = category) => {
    const activePool =
      nextCategory === 'all'
        ? EXCUSES
        : EXCUSES.filter((item) => item.category === nextCategory);
    const candidates =
      activePool.length > 1
        ? activePool.filter((item) => item.text !== current.text)
        : activePool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)] ?? EXCUSES[0];
    setCurrent(picked);
    setSpinCount((c) => c + 1);
    setCopied(false);
    playBubblePop(1.0 + Math.random() * 0.25);
  };

  const copyExcuse = async () => {
    try {
      await navigator.clipboard.writeText(current.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be restricted in non-HTTPS contexts
    }
  };

  return (
    <div className="flex h-full min-h-[480px] flex-col items-center justify-between bg-gradient-to-br from-purple-700 via-fuchsia-700 to-rose-600 p-6 text-white">
      {/* Filter Pills */}
      <div className="flex flex-wrap justify-center gap-2">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setCategory(tab.id);
              generateExcuse(tab.id);
            }}
            className={`cursor-pointer rounded-2xl px-3.5 py-1.5 text-xs font-extrabold transition ${
              category === tab.id
                ? 'bg-white text-slate-900 shadow-md'
                : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Excuse Card */}
      <div className="my-6 w-full max-w-xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={`${current.text}-${spinCount}`}
            initial={{ opacity: 0, rotateX: -12, y: 14 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            exit={{ opacity: 0, rotateX: 12, y: -14 }}
            transition={{ duration: 0.2 }}
            className="rounded-[28px] border-4 border-white/80 bg-white p-6 text-slate-900 shadow-2xl sm:p-8"
          >
            <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-purple-600">
              <span>Certified Alibi #{spinCount + 1}</span>
              <span className="rounded-full bg-purple-100 px-2.5 py-0.5">{current.category}</span>
            </div>

            <p className="font-display mt-4 text-2xl font-bold leading-snug text-slate-900 sm:text-3xl">
              &ldquo;{current.text}&rdquo;
            </p>

            {/* Believability Meter */}
            <div className="mt-6">
              <div className="flex items-center justify-between text-xs font-extrabold text-slate-500">
                <span>Believability Rating</span>
                <span>{current.believability}%</span>
              </div>
              <div className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    current.believability > 70
                      ? 'bg-emerald-500'
                      : current.believability > 35
                        ? 'bg-amber-400'
                        : 'bg-rose-500'
                  }`}
                  style={{ width: `${current.believability}%` }}
                />
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => generateExcuse(category)}
          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-amber-300 px-6 py-3 font-display text-base font-bold text-slate-950 shadow-[0_5px_0_#b45309] transition hover:brightness-105 active:translate-y-0.5"
        >
          <Shuffle className="h-4 w-4" />
          Generate Excuse ({pool.length})
        </button>

        <button
          type="button"
          onClick={() => void copyExcuse()}
          className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white/20 px-4 py-3 text-sm font-extrabold text-white backdrop-blur-md transition hover:bg-white/30"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-300" /> : <Copy className="h-4 w-4" />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  );
}
