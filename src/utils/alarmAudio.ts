import { getCustomRingtoneBlob } from './audioStore';

export interface AlarmTonePreset {
  id: string;
  label: string;
  description: string;
  bpm: number;
}

export const ALARM_TONES: AlarmTonePreset[] = [
  {
    id: 'amanhecer',
    label: 'Amanhecer Suave',
    description: 'Acordes quentes e melodia calma para acordar sem sobressalto',
    bpm: 92,
  },
  {
    id: 'energia',
    label: 'Energia Matinal',
    description: 'Ritmo alegre em marimba para começar tarefas com disposição',
    bpm: 118,
  },
  {
    id: 'treino',
    label: 'Pulso de Treino',
    description: 'Batida energética para ir treinar ou iniciar exercício rápido',
    bpm: 128,
  },
  {
    id: 'zen',
    label: 'Foco Zen',
    description: 'Notas serenas ideais para leitura, estudo ou meditação',
    bpm: 74,
  },
  {
    id: 'sino',
    label: 'Sino Clássico',
    description: 'Toque limpo e nítido para compromissos urgentes',
    bpm: 110,
  },
];

export function getToneLabel(toneId: string | undefined, customName?: string): string {
  if (!toneId) return ALARM_TONES[0].label;
  if (toneId.startsWith('custom:')) return customName || 'Música personalizada';
  return ALARM_TONES.find((t) => t.id === toneId)?.label || ALARM_TONES[0].label;
}

let activeStopFn: (() => void) | null = null;

export function stopCurrentAlarmPlayback(): void {
  if (activeStopFn) {
    const fn = activeStopFn;
    activeStopFn = null;
    try {
      fn();
    } catch {
      // ignore teardown errors
    }
  }
}

function playNote(
  ctx: AudioContext,
  master: GainNode,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peak = 0.16,
  filterFreq?: number
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(peak, ctx.currentTime + startOffset + 0.035);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  if (filterFreq) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, ctx.currentTime + startOffset);
    osc.connect(filter);
    filter.connect(gain);
  } else {
    osc.connect(gain);
  }

  gain.connect(master);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.05);
}

function playKick(ctx: AudioContext, master: GainNode, startOffset: number, peak = 0.25) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  const t = ctx.currentTime + startOffset;
  osc.frequency.setValueAtTime(140, t);
  osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
  gain.gain.setValueAtTime(peak, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t);
  osc.stop(t + 0.24);
}

function schedulePattern(ctx: AudioContext, master: GainNode, toneId: string): number {
  switch (toneId) {
    case 'energia': {
      // Bright C major / G / Am / F upbeat marimba motif (3.2s loop)
      const seq = [
        [523.25, 0.0], [659.25, 0.2], [783.99, 0.4], [1046.5, 0.6],
        [783.99, 0.8], [659.25, 1.0], [587.33, 1.2], [783.99, 1.4],
        [659.25, 1.6], [880.0, 1.8], [1046.5, 2.0], [880.0, 2.2],
        [698.46, 2.4], [880.0, 2.6], [783.99, 2.8], [659.25, 3.0],
      ];
      seq.forEach(([f, t]) => playNote(ctx, master, f, t, 0.26, 'triangle', 0.17, 2600));
      [0, 0.8, 1.6, 2.4].forEach((t) => playKick(ctx, master, t, 0.14));
      [0.0, 1.6].forEach((t) => playNote(ctx, master, 261.63, t, 0.75, 'sine', 0.12));
      return 3200;
    }
    case 'treino': {
      // Energetic rhythmic pulse (2.0s loop)
      [0, 0.5, 1.0, 1.5].forEach((t) => playKick(ctx, master, t, 0.28));
      const bass = [110, 110, 130.81, 146.83];
      bass.forEach((f, i) => playNote(ctx, master, f, i * 0.5 + 0.25, 0.22, 'sawtooth', 0.09, 650));
      const synth = [
        [440, 0.0], [523.25, 0.25], [659.25, 0.5], [523.25, 0.75],
        [440, 1.0], [587.33, 1.25], [659.25, 1.5], [783.99, 1.75],
      ];
      synth.forEach(([f, t]) => playNote(ctx, master, f, t, 0.18, 'triangle', 0.14, 2400));
      return 2000;
    }
    case 'zen': {
      // Calm pentatonic chimes & warm pad (4.2s loop)
      playNote(ctx, master, 261.63, 0.0, 3.8, 'sine', 0.09);
      playNote(ctx, master, 392.0, 0.0, 3.8, 'sine', 0.07);
      const chimes = [
        [523.25, 0.1], [587.33, 0.9], [659.25, 1.7], [783.99, 2.5], [659.25, 3.3],
      ];
      chimes.forEach(([f, t]) => playNote(ctx, master, f, t, 1.6, 'sine', 0.12));
      return 4200;
    }
    case 'sino': {
      // Crisp modern alarm bell chime (2.2s loop)
      [0.0, 0.22, 0.44].forEach((t, i) =>
        playNote(ctx, master, i === 2 ? 1046.5 : 880.0, t, 0.55, 'sine', 0.16)
      );
      [1.1, 1.32].forEach((t) => playNote(ctx, master, 783.99, t, 0.5, 'triangle', 0.12, 2800));
      return 2200;
    }
    case 'amanhecer':
    default: {
      // Warm sunrise chord arpeggio (4.0s loop)
      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0], // Am7
        [174.61, 220.0, 261.63, 329.63], // Fmaj7
        [196.0, 246.94, 293.66, 392.0], // G
      ];
      chords.forEach((chord, ci) => {
        const base = ci * 1.0;
        chord.forEach((freq, ni) => {
          playNote(ctx, master, freq, base + ni * 0.11, 1.15, 'triangle', 0.1, 1900);
        });
        playNote(ctx, master, chord[3] * 2, base + 0.5, 0.7, 'sine', 0.08);
      });
      return 4000;
    }
  }
}

export function startAlarmPlayback(
  toneId = 'amanhecer',
  options: { loop?: boolean; volume?: number; onEnded?: () => void } = {}
): () => void {
  stopCurrentAlarmPlayback();

  const loop = options.loop ?? true;
  const volume = Math.min(1, Math.max(0.05, options.volume ?? 0.85));
  let cancelled = false;
  let audioEl: HTMLAudioElement | null = null;
  let objectUrl: string | null = null;
  let audioCtx: AudioContext | null = null;
  let loopTimer: number | null = null;

  const stop = () => {
    cancelled = true;
    if (loopTimer !== null) {
      window.clearTimeout(loopTimer);
      loopTimer = null;
    }
    if (audioEl) {
      try {
        audioEl.pause();
        audioEl.src = '';
      } catch {
        // ignore
      }
      audioEl = null;
    }
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
    if (activeStopFn === stop) activeStopFn = null;
  };

  activeStopFn = stop;

  const playSynth = (synthId: string) => {
    if (cancelled) return;
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      audioCtx = new AudioCtx();
      const master = audioCtx.createGain();
      master.gain.value = volume;
      master.connect(audioCtx.destination);

      const runOnce = () => {
        if (cancelled || !audioCtx) return;
        const durationMs = schedulePattern(audioCtx, master, synthId);
        if (loop) {
          loopTimer = window.setTimeout(runOnce, durationMs);
        } else {
          loopTimer = window.setTimeout(() => {
            stop();
            options.onEnded?.();
          }, durationMs + 120);
        }
      };

      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      runOnce();
    } catch {
      // Blocked before user gesture
    }
  };

  if (toneId.startsWith('custom:')) {
    getCustomRingtoneBlob(toneId)
      .then((blob) => {
        if (cancelled) return;
        if (!blob) {
          playSynth('amanhecer');
          return;
        }
        objectUrl = URL.createObjectURL(blob);
        audioEl = new Audio(objectUrl);
        audioEl.loop = loop;
        audioEl.volume = volume;
        if (!loop) {
          audioEl.onended = () => {
            stop();
            options.onEnded?.();
          };
        }
        audioEl.play().catch(() => {
          if (!cancelled) playSynth('amanhecer');
        });
      })
      .catch(() => {
        if (!cancelled) playSynth('amanhecer');
      });
  } else {
    playSynth(toneId);
  }

  return stop;
}

export function playAlarmChime(): void {
  startAlarmPlayback('sino', { loop: false, volume: 0.7 });
}
