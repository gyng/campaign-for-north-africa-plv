// Puts a clean recording on the air: a narrow band, an overdriven valve set, hiss, crackle and slow fading.

/** Loudness of the voice and of the noise under it, for a clear station and for a hopeless one. */
const VOICE = [0.285, 0.05];
const HISS = [0.06, 0.11];
const CLICK = 0.35;
const mix = ([clear, poor]: number[], bad: number) => clear * (poor / clear) ** bad;
/** Seconds between the key going down and the first word, and between the last word and the key going up. */
export const KEY = 0.22;

const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
/** Hiss, and now and then a crack in it. Four seconds, played round and round. */
function noise(ctx: BaseAudioContext) {
  let buffer = noises.get(ctx);
  if (buffer) return buffer;
  buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const x = buffer.getChannelData(0);
  let crack = 0;
  for (let i = 0; i < x.length; i++) {
    if (Math.random() < 9 / ctx.sampleRate) crack = 1 + Math.random() * 3;
    x[i] = (Math.random() * 2 - 1) * (0.22 + crack * 0.25);
    crack *= 0.996;
  }
  noises.set(ctx, buffer);
  return buffer;
}
/** Bends loud parts over, as a set does that is turned up too far. */
function drive(ctx: BaseAudioContext, hard: number) {
  const bend = ctx.createWaveShaper();
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh(((i - 512) / 512) * hard) / Math.tanh(hard);
  bend.curve = curve;
  bend.oversample = "2x";
  return bend;
}
/** Four poles on each side of what gets through. */
function band(ctx: BaseAudioContext, low: number, high: number) {
  const parts = [low, low, high, high].map((f, i) => {
    const pass = ctx.createBiquadFilter();
    pass.type = i < 2 ? "highpass" : "lowpass";
    pass.frequency.value = f;
    pass.Q.value = i % 2 ? 1.1 : 0.6;
    return pass;
  });
  parts.reduce((a, b) => a.connect(b) as BiquadFilterNode);
  return [parts[0], parts[3]] as const;
}

/** How a station comes in: `clear` is 1 for one close by and 0 for the worst, `pan` is -1 to 1. */
export type Air = { clear: number; pan: number };
/** One message on the air. The voice goes into `input`, `KEY` seconds after the key goes down. */
export function onAir(ctx: BaseAudioContext, out: AudioNode, { clear, pan }: Air) {
  const bad = 1 - Math.min(Math.max(clear, 0), 1);
  const [low, high] = [280 + bad * 220, 3100 - bad * 1250];
  const [side, fade, hiss, voice] = [
    ctx.createStereoPanner(),
    ctx.createGain(),
    ctx.createGain(),
    ctx.createGain(),
  ];
  side.pan.value = pan;
  fade.connect(side).connect(out);
  // Voice, band, valves, and the band once more for what the valves added.
  const [input, narrow] = band(ctx, low, high);
  const [again, end] = band(ctx, low, high);
  voice.gain.value = mix(VOICE, bad);
  narrow.connect(drive(ctx, 1.6 + bad * 4)).connect(again);
  end.connect(voice).connect(fade);
  // Noise, only while the key is down.
  const [static_, tone] = [ctx.createBufferSource(), ctx.createOscillator()];
  static_.buffer = noise(ctx);
  static_.loop = true;
  hiss.gain.value = 0;
  const [thin, thinned] = band(ctx, low, high);
  static_.connect(thin);
  thinned.connect(hiss).connect(fade);
  // Another station's carrier, whistling far off.
  const whistle = ctx.createGain();
  whistle.gain.value = bad * 0.05;
  tone.frequency.value = 900 + Math.random() * 500;
  tone.connect(whistle).connect(hiss);
  const click = (at: number) => {
    const [source, level] = [ctx.createBufferSource(), ctx.createGain()];
    source.buffer = noise(ctx);
    level.gain.setValueAtTime(CLICK, at);
    level.gain.exponentialRampToValueAtTime(0.001, at + 0.03);
    source.connect(level).connect(fade);
    source.start(at, Math.random() * 3, 0.04);
  };
  return {
    input,
    /** The key goes down at `from` and up at `to`, in seconds of the context. */
    key(from: number, to: number) {
      static_.start(from, Math.random() * 3);
      tone.start(from);
      hiss.gain.setValueAtTime(mix(HISS, bad), from);
      hiss.gain.setValueAtTime(0, to);
      static_.stop(to + 0.1);
      tone.stop(to + 0.1);
      click(from);
      click(to);
      // It swells and sinks every few seconds, the more so from far away.
      const steps = Math.max(2, Math.ceil((to - from) / 0.4));
      const phase = Math.random() * 6;
      const depth = 0.08 + bad * 0.4;
      const wave = (i: number) => Math.sin(phase + i * 0.62) * 0.65 + Math.sin(phase * 2 + i * 1.47) * 0.35;
      const curve = Float32Array.from({ length: steps }, (_, i) => 1 - depth * (0.5 + 0.5 * wave(i)));
      fade.gain.setValueCurveAtTime(curve, from, to - from + 0.05);
    },
  };
}
