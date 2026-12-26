// What distance does to a sound: the air takes the high notes, it comes later, and more of it by way of the land.
import type { Place } from "../data/barks.ts";

/** From this near a sound is as it was recorded, and from this far there is not much left of it. In hexes. */
const [CLOSE, REMOTE] = [9, 110];
/** What gets through from close by and from far off, in hertz. */
const [BRIGHT, DARK] = [18000, 900];
/** Seconds later for each hex. Real sound would need far longer, and a shot must still belong to its flash. */
const [SLOW, LATEST] = [0.005, 0.5];
/** How the land answers: seconds until it is silent, how much of it, and how bright the answer is, 0 to 1. */
const LANDS: Record<Place, [length: number, much: number, bright: number]> = {
  // Nothing in the way: thin and long.
  desert: [2.6, 0.45, 0.3],
  gravel: [2.7, 0.45, 0.28],
  steppe: [2.8, 0.45, 0.25],
  upland: [1.5, 0.42, 0.2],
  rhineland: [1.6, 0.42, 0.22],
  polder: [1.8, 0.4, 0.3],
  river: [2.2, 0.5, 0.25],
  island: [2.4, 0.6, 0.3],
  ridges: [2.4, 0.6, 0.3],
  maple: [1.9, 0.5, 0.22],
  monsoon: [2.4, 0.6, 0.3],
  // Flat, dry and nobody about.
  wheatbelt: [2.7, 0.42, 0.28],
  // Snow takes the ring out of it.
  taiga: [1.7, 0.35, 0.16],
  // Steep wet hills close round the harbour.
  volcano: [2.2, 0.55, 0.28],
  ash: [1.4, 0.4, 0.16],
  // Bare hills, and soft ground between them.
  peat: [2.5, 0.5, 0.24],
  // Bare mountains on both sides of a valley.
  stony: [2.3, 0.55, 0.28],
  // Bare mountains, higher still.
  hindukush: [2.5, 0.55, 0.3],
  // Bare mountains, and olives by the sea.
  aegean: [2.2, 0.5, 0.26],
  // Every bank and hedge takes some of it.
  bocage: [1.3, 0.38, 0.2],
  // Leaves swallow it.
  jungle: [1.1, 0.5, 0.12],
};

/** 0 close by and 1 far off. Twice as far is always the same step. */
export const depthOf = (far: number) =>
  Math.min(Math.max(Math.log(far / CLOSE) / Math.log(REMOTE / CLOSE), 0), 1);
export const cutoff = (depth: number) => BRIGHT * (DARK / BRIGHT) ** (depth ** 1.25);

/** Noise that dies away and loses its high notes on the way, a little different on both sides. */
function answer(ctx: BaseAudioContext, place: Place) {
  const [length, , bright] = LANDS[place];
  const size = Math.round(length * ctx.sampleRate);
  const buffer = ctx.createBuffer(2, size, ctx.sampleRate);
  for (let side = 0; side < 2; side++) {
    const x = buffer.getChannelData(side);
    let low = 0;
    for (let i = 0; i < size; i++) {
      const t = i / size;
      low += (Math.random() * 2 - 1 - low) * (bright * (1 - t) ** 2 + 0.02);
      // It swells for a moment, because the nearest hill is not at the gun.
      x[i] = low * Math.min(1, t * 25) * Math.exp(-6 * t);
    }
  }
  return buffer;
}

/** The land around the camera, which answers every sound that is sent `through` it. */
export class Distance {
  private echo: ConvolverNode;
  private back: GainNode;
  private place: Place | null = null;
  private ctx: BaseAudioContext;
  private out: AudioNode;
  constructor(ctx: BaseAudioContext, out: AudioNode) {
    this.ctx = ctx;
    this.out = out;
    this.echo = ctx.createConvolver();
    this.back = ctx.createGain();
    this.echo.connect(this.back).connect(out);
  }
  /** Another country answers in another way. */
  set land(place: Place) {
    if (place === this.place) return;
    this.place = place;
    this.echo.buffer = answer(this.ctx, place);
    this.back.gain.value = LANDS[place][1];
  }
  /** Sends a sound from `far` hexes away. Gives the seconds that it is late. */
  through(source: AudioNode, far: number, gain: number, pan: number) {
    const { ctx } = this;
    const depth = depthOf(far);
    const [air, side, straight, round] = [
      ctx.createBiquadFilter(),
      ctx.createStereoPanner(),
      ctx.createGain(),
      ctx.createGain(),
    ];
    air.type = "lowpass";
    air.Q.value = 0.5;
    air.frequency.value = cutoff(depth);
    side.pan.value = pan * (1 - 0.35 * depth);
    straight.gain.value = gain * (1 - 0.5 * depth);
    round.gain.value = gain * (0.06 + 0.94 * depth);
    source.connect(air).connect(side);
    side.connect(straight).connect(this.out);
    side.connect(round).connect(this.echo);
    return Math.min(Math.max(far - CLOSE, 0) * SLOW, LATEST);
  }
}
