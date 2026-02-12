export type MoveSoundType = 'move' | 'capture' | 'check';
export type MoveSoundTheme = 'lichess' | 'chesscom';

let audioContext: AudioContext | null = null;
const MAX_GAIN = 1.0;
const MAX_VOLUME_MULTIPLIER = 8.0;

const clampVolume = (volume: number) => Math.min(Math.max(volume, 0), 1);
const resolveGain = (peakGain: number, volume: number) => {
  const adjustedGain = peakGain * clampVolume(volume) * MAX_VOLUME_MULTIPLIER;
  return Math.min(adjustedGain, MAX_GAIN);
};

const getAudioContext = () => {
  if (typeof window === 'undefined') return null;
  if (!audioContext) {
    const Context = window.AudioContext || (window as any).webkitAudioContext;
    if (!Context) return null;
    audioContext = new Context();
  }
  return audioContext;
};

const playTone = (
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  type: OscillatorType,
  peakGain: number,
  volume: number
) => {
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, startTime);

  const adjustedGain = resolveGain(peakGain, volume);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(adjustedGain, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  oscillator.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
};

const playNoiseClick = (
  ctx: AudioContext,
  startTime: number,
  duration: number,
  filterFreq: number,
  peakGain: number,
  volume: number
) => {
  const buffer = ctx.createBuffer(1, Math.max(1, duration * ctx.sampleRate), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }

  const source = ctx.createBufferSource();
  source.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(filterFreq, startTime);

  const gain = ctx.createGain();
  const adjustedGain = resolveGain(peakGain, volume);
  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.exponentialRampToValueAtTime(adjustedGain, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  source.start(startTime);
  source.stop(startTime + duration + 0.02);
};

const lichessBeep = (ctx: AudioContext, type: MoveSoundType, now: number, volume: number) => {
  if (type === 'check') {
    playTone(ctx, 720, now, 0.06, 'sine', 0.08, volume);
    playTone(ctx, 900, now + 0.08, 0.06, 'sine', 0.08, volume);
    return;
  }
  if (type === 'capture') {
    playTone(ctx, 520, now, 0.08, 'sine', 0.09, volume);
    return;
  }
  playTone(ctx, 640, now, 0.05, 'sine', 0.07, volume);
};

const chessComClick = (ctx: AudioContext, type: MoveSoundType, now: number, volume: number) => {
  if (type === 'check') {
    playNoiseClick(ctx, now, 0.07, 1100, 0.09, volume);
    playNoiseClick(ctx, now + 0.09, 0.07, 1500, 0.09, volume);
    return;
  }
  if (type === 'capture') {
    playNoiseClick(ctx, now, 0.12, 900, 0.12, volume);
    return;
  }
  playNoiseClick(ctx, now, 0.08, 1200, 0.08, volume);
};

const SOUND_THEME: MoveSoundTheme = 'lichess';

export const playMoveSound = (
  type: MoveSoundType,
  theme: MoveSoundTheme = SOUND_THEME,
  volume: number = 0.7
) => {
  const ctx = getAudioContext();
  if (!ctx) return;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => undefined);
  }

  const now = ctx.currentTime;
  const normalizedVolume = clampVolume(volume);

  if (theme === 'chesscom') {
    chessComClick(ctx, type, now, normalizedVolume);
    return;
  }

  lichessBeep(ctx, type, now, normalizedVolume);
};

export const getMoveSoundType = (move: { san?: string; flags?: string }): MoveSoundType => {
  const san = move.san || '';
  if (san.includes('+') || san.includes('#')) return 'check';
  const flags = move.flags || '';
  if (flags.includes('c') || flags.includes('e')) return 'capture';
  return 'move';
};
