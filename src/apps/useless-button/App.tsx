import { useState } from 'react';
import { motion } from 'framer-motion';
import { playBubblePop, playFailBuzz, playMemeSound } from '../../lib/audio';

const ESCALATION_MESSAGES: Array<{ min: number; text: string }> = [
  { min: 0, text: 'Do not press this button. Seriously, it does nothing.' },
  { min: 1, text: 'Nothing happened. See? Told you.' },
  { min: 2, text: 'Still nothing. Just pixels changing color.' },
  { min: 3, text: 'Why are you clicking it again?' },
  { min: 5, text: 'You just burned 0.00014 calories. Worth it?' },
  { min: 8, text: 'Okay, stop. The button is getting self-conscious.' },
  { min: 12, text: 'Plot twist: there is no secret achievement at 15 clicks.' },
  { min: 15, text: 'Congratulations! Your prize is... another message.' },
  { min: 20, text: 'Somewhere, a toaster is doing more meaningful work than this.' },
  { min: 26, text: 'Please blink and touch grass (or try Digital Sand instead).' },
  { min: 35, text: 'Fine. You officially defeated the Useless Button. Happy now?' },
  { min: 50, text: 'LEGENDARY PERSISTENCE. Still 100% useless though.' },
];

const RANDOM_QUIPS = [
  'Beep boop. Productivity successfully delayed.',
  '404: Purpose not found.',
  'A pigeon just ignored your click.',
  'Loading meaningful outcome... failed!',
  'Your mouse switch hates you right now.',
  'That click echoed through the void and bounced back.',
  'Technically, this is cardio for your finger.',
  'Warning: Excessive clicking may cause mild amusement.',
  'The button has filed a tiny complaint with management.',
  'Congratulations, you are now the button’s favorite person.',
  'A committee of rubber ducks reviewed that click: inconclusive.',
  'Somewhere, a spreadsheet just became slightly less exciting.',
  'That was brave. Pointless, but brave.',
  'The button moved because it pays rent in chaos.',
  'Your curiosity is doing all the heavy lifting here.',
  'Breaking news: local button refuses to develop a purpose.',
  'You clicked so confidently. The button respects the commitment.',
];

export default function UselessButton() {
  const [clicks, setClicks] = useState(0);
  const [message, setMessage] = useState(ESCALATION_MESSAGES[0].text);
  const [buttonPosition, setButtonPosition] = useState({ x: 50, y: 50 });
  const [themeIndex, setThemeIndex] = useState(0);

  const backgrounds = [
    'from-slate-900 via-slate-800 to-slate-950',
    'from-rose-950 via-slate-900 to-amber-950',
    'from-indigo-950 via-purple-950 to-slate-950',
    'from-emerald-950 via-slate-900 to-cyan-950',
  ];

  const handlePress = () => {
    const next = clicks + 1;
    setClicks(next);

    if (next % 13 === 0) {
      playMemeSound('boing');
      setThemeIndex((i) => (i + 1) % backgrounds.length);
    } else if (next % 7 === 0) {
      playFailBuzz();
    } else {
      playBubblePop(0.85 + (next % 5) * 0.12);
    }

    // The button relocates after every click, while staying inside the play area.
    setButtonPosition({
      x: Math.round(16 + Math.random() * 68),
      y: Math.round(18 + Math.random() * 64),
    });

    const milestone = [...ESCALATION_MESSAGES].reverse().find((m) => next >= m.min);
    if (milestone && next === milestone.min) {
      setMessage(milestone.text);
    } else if (next > 10 && Math.random() < 0.65) {
      setMessage(RANDOM_QUIPS[Math.floor(Math.random() * RANDOM_QUIPS.length)]);
    } else if (milestone) {
      setMessage(milestone.text);
    }
  };

  const buttonText =
    clicks === 0
      ? 'PRESS ME'
      : clicks < 6
        ? 'NOPE'
        : clicks < 15
          ? 'STOP IT'
          : clicks < 30
            ? 'WHY?!'
            : 'CHAOS';

  return (
    <div
      className={`flex h-full min-h-[460px] flex-col items-center justify-between bg-gradient-to-br ${backgrounds[themeIndex]} p-6 text-center text-white transition-colors duration-500`}
    >
      <div className="rounded-full bg-white/10 px-4 py-1.5 text-xs font-extrabold tracking-wider uppercase text-amber-300">
        Useless Clicks: {clicks}
      </div>

      <div className="flex w-full max-w-2xl flex-col items-center justify-center gap-8">
        <div className="relative h-72 w-full max-w-xl">
          <motion.div
            animate={{ left: `${buttonPosition.x}%`, top: `${buttonPosition.y}%` }}
            transition={{ type: 'spring', stiffness: 280, damping: 22 }}
            className="absolute z-10 flex w-56 -translate-x-1/2 -translate-y-1/2 flex-col items-center"
          >
            {/* Metallic base */}
            <div className="h-44 w-56 rounded-[50%] bg-gradient-to-b from-slate-600 to-slate-900 p-3 shadow-[0_18px_35px_rgba(0,0,0,0.65)] ring-4 ring-slate-700">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.94, y: 8 }}
                onClick={handlePress}
                className="flex h-full w-full cursor-pointer items-center justify-center rounded-[50%] bg-gradient-to-b from-rose-400 via-red-500 to-red-700 font-display text-2xl font-bold tracking-wider text-white shadow-[0_10px_0_#7f1d1d,inset_0_8px_14px_rgba(255,255,255,0.4)] transition focus:outline-none"
              >
                {buttonText}
              </motion.button>
            </div>
          </motion.div>
        </div>

        <motion.div
          key={message + clicks}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="max-w-md rounded-2xl border border-white/15 bg-white/10 px-6 py-4 backdrop-blur-md"
        >
          <p className="font-display text-lg font-semibold text-white sm:text-xl">{message}</p>
        </motion.div>
      </div>

      <p className="text-xs font-semibold text-white/50">
        Tip: Nothing good happens at 100 clicks either. Probably.
      </p>
    </div>
  );
}
