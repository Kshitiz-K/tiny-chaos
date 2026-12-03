let sharedAudioCtx: AudioContext | null = null;

export function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume();
  }
  return sharedAudioCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

export function playBubblePop(pitchFactor = 1): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const startFreq = 420 * pitchFactor;
  osc.frequency.setValueAtTime(startFreq, now);
  osc.frequency.exponentialRampToValueAtTime(startFreq * 2.4, now + 0.045);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.32, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.07);

  // Tiny crisp air snap
  const noise = ctx.createBufferSource();
  noise.buffer = createNoiseBuffer(ctx, 0.03);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800 * pitchFactor;
  filter.Q.value = 2;

  const noiseGain = ctx.createGain();
  noiseGain.gain.setValueAtTime(0.18, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

  noise.connect(filter);
  filter.connect(noiseGain);
  noiseGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.03);
}

export function playWheelTick(intensity = 0.8): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(920, now);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);

  gain.gain.setValueAtTime(Math.min(0.25, 0.12 + intensity * 0.1), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.032);
}

export function playVictoryChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [523.25, 659.25, 783.99, 1046.5];

  notes.forEach((freq, idx) => {
    const start = now + idx * 0.065;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.16, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

export function playFailBuzz(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(175, now);
  osc.frequency.linearRampToValueAtTime(115, now + 0.22);

  gain.gain.setValueAtTime(0.16, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.25);
}

export type MemeSoundId =
  | 'vine-boom'
  | 'airhorn'
  | 'sad-trombone'
  | 'ba-dum-tss'
  | 'boing'
  | 'error-bonk'
  | 'laser-pew'
  | 'level-up'
  | 'dramatic'
  | 'quack'
  | 'oof-thud'
  | 'cha-ching';

export function playMemeSound(id: MemeSoundId): number {
  const ctx = getAudioContext();
  if (!ctx) return 300;
  const now = ctx.currentTime;

  switch (id) {
    case 'vine-boom': {
      const sub = ctx.createOscillator();
      const subGain = ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(135, now);
      sub.frequency.exponentialRampToValueAtTime(34, now + 0.65);

      subGain.gain.setValueAtTime(0.75, now);
      subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      sub.connect(subGain);
      subGain.connect(ctx.destination);
      sub.start(now);
      sub.stop(now + 0.88);

      const punch = ctx.createBufferSource();
      punch.buffer = createNoiseBuffer(ctx, 0.14);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(650, now);
      lp.frequency.exponentialRampToValueAtTime(80, now + 0.12);
      const pGain = ctx.createGain();
      pGain.gain.setValueAtTime(0.5, now);
      pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
      punch.connect(lp);
      lp.connect(pGain);
      pGain.connect(ctx.destination);
      punch.start(now);
      punch.stop(now + 0.14);
      return 850;
    }

    case 'airhorn': {
      const bursts = [
        [0, 0.14],
        [0.18, 0.14],
        [0.36, 0.55],
      ];
      bursts.forEach(([offset, dur]) => {
        [370, 466.16, 554.37, 372.5].forEach((freq) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq * 0.96, now + offset);
          osc.frequency.linearRampToValueAtTime(freq, now + offset + 0.03);

          const filter = ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.value = 2600;

          gain.gain.setValueAtTime(0.001, now + offset);
          gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.02);
          gain.gain.setValueAtTime(0.085, now + offset + dur - 0.04);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + dur + 0.02);
        });
      });
      return 920;
    }

    case 'sad-trombone': {
      const steps = [
        { freq: 311.13, start: 0, dur: 0.34, slide: 304 },
        { freq: 293.66, start: 0.38, dur: 0.34, slide: 286 },
        { freq: 277.18, start: 0.76, dur: 0.34, slide: 270 },
        { freq: 261.63, start: 1.14, dur: 0.72, slide: 235 },
      ];
      steps.forEach((step) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(step.freq, now + step.start);
        osc.frequency.linearRampToValueAtTime(step.slide, now + step.start + step.dur);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1100, now + step.start);
        filter.frequency.linearRampToValueAtTime(600, now + step.start + step.dur);

        gain.gain.setValueAtTime(0.001, now + step.start);
        gain.gain.linearRampToValueAtTime(0.18, now + step.start + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + step.start + step.dur);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + step.start);
        osc.stop(now + step.start + step.dur + 0.02);
      });
      return 1850;
    }

    case 'ba-dum-tss': {
      [0, 0.16].forEach((offset, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(i === 0 ? 190 : 145, now + offset);
        osc.frequency.exponentialRampToValueAtTime(65, now + offset + 0.13);
        gain.gain.setValueAtTime(0.38, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.15);
      });
      const cym = ctx.createBufferSource();
      cym.buffer = createNoiseBuffer(ctx, 0.55);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 5000;
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.28, now + 0.34);
      cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.88);
      cym.connect(hp);
      hp.connect(cGain);
      cGain.connect(ctx.destination);
      cym.start(now + 0.34);
      cym.stop(now + 0.89);
      return 900;
    }

    case 'boing': {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.18);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.65);

      lfo.frequency.value = 18;
      lfoGain.gain.setValueAtTime(70, now);
      lfoGain.gain.exponentialRampToValueAtTime(5, now + 0.65);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);

      gain.gain.setValueAtTime(0.3, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);

      osc.connect(gain);
      gain.connect(ctx.destination);
      lfo.start(now);
      osc.start(now);
      lfo.stop(now + 0.68);
      osc.stop(now + 0.68);
      return 680;
    }

    case 'error-bonk': {
      [
        [0, 392, 0.11],
        [0.12, 261.63, 0.25],
      ].forEach(([offset, freq, dur]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + offset);
        gain.gain.setValueAtTime(0.26, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + dur + 0.02);
      });
      return 380;
    }

    case 'laser-pew': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1500, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.26);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2800;

      gain.gain.setValueAtTime(0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

      osc.connect(lp);
      lp.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.29);
      return 290;
    }

    case 'level-up': {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.055;
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.11, start);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.19);
      });
      return 520;
    }

    case 'dramatic': {
      const hits = [
        { offset: 0, dur: 0.2, freqs: [196, 293.66] },
        { offset: 0.24, dur: 0.2, freqs: [196, 293.66] },
        { offset: 0.48, dur: 0.85, freqs: [155.56, 233.08, 311.13] },
      ];
      hits.forEach((hit) => {
        hit.freqs.forEach((freq) => {
          const osc = ctx.createOscillator();
          const lp = ctx.createBiquadFilter();
          const gain = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now + hit.offset);
          lp.type = 'lowpass';
          lp.frequency.value = 1400;
          gain.gain.setValueAtTime(0.001, now + hit.offset);
          gain.gain.linearRampToValueAtTime(0.13, now + hit.offset + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + hit.offset + hit.dur);
          osc.connect(lp);
          lp.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + hit.offset);
          osc.stop(now + hit.offset + hit.dur + 0.02);
        });
      });
      return 1350;
    }

    case 'quack': {
      [0, 0.16].forEach((offset) => {
        const osc = ctx.createOscillator();
        const bp = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(340, now + offset);
        osc.frequency.exponentialRampToValueAtTime(240, now + offset + 0.11);

        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1150, now + offset);
        bp.frequency.exponentialRampToValueAtTime(750, now + offset + 0.11);
        bp.Q.value = 4.5;

        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.linearRampToValueAtTime(0.45, now + offset + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.12);

        osc.connect(bp);
        bp.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.13);
      });
      return 300;
    }

    case 'oof-thud': {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(230, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.19);
      gain.gain.setValueAtTime(0.36, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.21);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.22);
      return 240;
    }

    case 'cha-ching': {
      [
        { offset: 0, freq: 1760, dur: 0.18 },
        { offset: 0.09, freq: 2349.32, dur: 0.52 },
      ].forEach((bell) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(bell.freq, now + bell.offset);
        gain.gain.setValueAtTime(0.24, now + bell.offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + bell.offset + bell.dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + bell.offset);
        osc.stop(now + bell.offset + bell.dur + 0.02);
      });
      return 620;
    }
  }
}
