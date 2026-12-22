// Plays the recordings: single sounds, and loops whose level follows what the camera is looking at.
import {
  ALARM,
  BEDS,
  type Bed,
  BURST,
  type Cue,
  DESK,
  FIGHT,
  LOOP_PAD,
  MAP,
  PLANE,
  SHIPS,
  THUNDER,
} from "../data/sound.ts";
import type { Camera } from "../render/camera.ts";
import type { Session } from "../sim/session.ts";
import type { SoundName } from "../ui/desk.ts";
import { type Air, KEY, onAir } from "./radio.ts";

/** The same sound twice within this many seconds is one sound. */
const GAP = 0.09;
/** News often comes in bunches. The bell and the telephone ring once for all of it. */
const NEWS_GAP = 3;
/** Shots at once, and seconds between them. More would be a roar, and the battle loop is that already. */
const SHOTS = 5;
const SHOT_GAP = 0.14;
/** Seconds between two alarms, before the same unit counts as newly met, and until somebody may speak after one. */
const [ALARM_GAP, MET_GAP, ALARM_LASTS] = [8, 60, 1.4];
/** Undoes the gain that a compressor in Web Audio adds by itself. */
const TRIM = 0.6;
/** How much the map steps back while somebody speaks. */
const HUSH = 0.6;
const RAIN = 3;
const STORM = 2;
type Near = (x: number, z: number) => number;
type How = { near?: number; vary?: number; pan?: number; gap?: number; out?: AudioNode; done?: () => void };

export class Sound {
  /** The player's setting, 0 to 1. */
  volume = 1;
  private ctx: AudioContext | null = null;
  private out!: GainNode;
  /** The map and the loops go through a compressor. Answers to the player do not, so a battle cannot bury them. */
  private field!: DynamicsCompressorNode;
  private trim!: GainNode;
  private files = new Map<string, Promise<AudioBuffer>>();
  private beds = new Map<Bed, GainNode>();
  private last = new Map<string, number>();
  private shots = 0;
  private lastShot = 0;
  /** When each unit was last in a fight, on the clock below. */
  private fought = new Map<number, number>();
  private clock = 0;
  private alarmed = -99;
  private tick = 0;
  private nextPlane = 20;
  private nextThunder = 5;

  /** Browsers allow no sound before the first click. */
  wake() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const ctx = (this.ctx = new AudioContext());
    this.out = ctx.createGain();
    this.out.gain.value = 0;
    this.out.connect(ctx.destination);
    this.field = ctx.createDynamicsCompressor();
    this.field.threshold.value = -20;
    this.field.knee.value = 10;
    this.field.ratio.value = 5;
    this.field.attack.value = 0.004;
    this.field.release.value = 0.2;
    this.trim = ctx.createGain();
    this.trim.gain.value = TRIM;
    this.field.connect(this.trim).connect(this.out);
    for (const bed of Object.keys(BEDS) as Bed[]) void this.loop(bed);
    const singles = [
      ...Object.values(DESK).flat(),
      ...FIGHT,
      ...Object.values(MAP),
      PLANE,
      SHIPS,
      THUNDER,
      ALARM,
      BURST,
    ];
    for (const c of singles) for (const f of c.files) void this.load(f);
  }
  private load(file: string) {
    let got = this.files.get(file);
    if (!got) {
      const { ctx } = this;
      got = fetch(file.includes("/") ? `./${file}` : `./sfx/${file}`)
        .then((r) => r.arrayBuffer())
        .then((b) => (ctx as AudioContext).decodeAudioData(b));
      this.files.set(file, got);
    }
    return got;
  }
  private async loop(bed: Bed) {
    const buffer = await this.load(BEDS[bed].files[0]);
    const ctx = this.ctx as AudioContext;
    const [source, gain] = [ctx.createBufferSource(), ctx.createGain()];
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = LOOP_PAD / 2;
    // Decoders drop a few samples at the end. The packed length is always whole 20 ms packets.
    source.loopEnd = Math.round(buffer.duration * 50) / 50 - LOOP_PAD * 1.5;
    gain.gain.value = 0;
    source.connect(gain).connect(this.field);
    source.start(0, LOOP_PAD + Math.random() * (buffer.duration - LOOP_PAD * 3));
    this.beds.set(bed, gain);
  }
  /** `near` is 1 in the middle of the view. Far sounds are quieter and duller. */
  private async cue(c: Cue, { near = 1, vary = 0, pan = 0, gap = GAP, out, done }: How = {}) {
    const { ctx } = this;
    if (!ctx || near < 0.04 || document.hidden) return done?.();
    const [name] = c.files;
    if (ctx.currentTime - (this.last.get(name) ?? -9) < gap) return done?.();
    this.last.set(name, ctx.currentTime);
    const buffer = await this.load(c.files[(Math.random() * c.files.length) | 0]);
    const source = ctx.createBufferSource();
    const [dull, side, gain] = [ctx.createBiquadFilter(), ctx.createStereoPanner(), ctx.createGain()];
    source.buffer = buffer;
    source.playbackRate.value = 1 + (Math.random() - 0.5) * vary;
    dull.type = "lowpass";
    dull.frequency.value = 500 * 40 ** near;
    side.pan.value = pan;
    gain.gain.value = c.gain * near;
    source
      .connect(dull)
      .connect(side)
      .connect(gain)
      .connect(out ?? this.field);
    if (done) source.onended = done;
    source.start();
  }
  play(name: SoundName) {
    const gap = name === "good" || name === "bad" ? NEWS_GAP : GAP;
    for (const c of DESK[name]) void this.cue(c, { vary: name === "pick" ? 0.12 : 0.04, gap, out: this.out });
  }
  /** Nothing can be heard now, whatever is played. */
  get silent() {
    return this.ctx?.state !== "running" || this.volume === 0 || document.hidden;
  }
  /** The alarm still rings. Whoever has something to say waits. */
  get alarming() {
    return this.clock - this.alarmed < ALARM_LASTS;
  }
  /** Looks for units of ours that have just met the enemy. */
  private meet(session: Session, camera: Camera, near: Near, menu: boolean, dt: number) {
    const { tick } = session.hud;
    const fresh = menu || tick < this.tick || !this.tick;
    this.tick = menu ? 0 : tick;
    this.clock += dt;
    if (fresh) this.fought.clear();
    if (menu) return;
    for (const u of session.units.values()) {
      if (u.side !== session.side) continue;
      const state = session.catalog.states[u.state];
      if (state !== "attacking" && state !== "defending") continue;
      const last = this.fought.get(u.id) ?? -99;
      this.fought.set(u.id, this.clock);
      // A war that is loaded in the middle of a fight has nothing new to tell.
      if (fresh || this.clock - last < MET_GAP) continue;
      const pan = Math.max(-1, Math.min(1, (u.x - camera.target.x) / (camera.distance * 0.6))) * 0.8;
      void this.cue(BURST, { near: near(u.x, u.z), vary: 0.1, pan });
      if (this.clock - this.alarmed < ALARM_GAP) continue;
      this.alarmed = this.clock;
      void this.cue(ALARM, { out: this.out });
    }
  }
  /** Somebody speaks, over everything else. Gives a way to cut them off. `done` is called when they are finished.
   * With `air`, it comes over the wireless. */
  speak(file: string, loud: number, done: () => void, air?: Air) {
    const ctx = this.ctx as AudioContext;
    const [gain, asked] = [ctx.createGain(), ctx.currentTime];
    let source: AudioBufferSourceNode | null = null;
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      this.trim.gain.setTargetAtTime(TRIM, ctx.currentTime, 0.3);
      done();
    };
    gain.gain.value = loud;
    gain.connect(this.out);
    const play = (buffer: AudioBuffer) => {
      // Too late to be an answer.
      if (over || ctx.currentTime - asked > 1) return end();
      source = ctx.createBufferSource();
      source.buffer = buffer;
      const from = ctx.currentTime + 0.02;
      if (air) {
        const set = onAir(ctx, gain, air);
        const to = from + KEY + buffer.duration + KEY / 2;
        set.key(from, to);
        source.connect(set.input);
        source.start(from + KEY);
      } else {
        source.connect(gain);
        source.start(from);
      }
      source.onended = end;
      this.trim.gain.setTargetAtTime(TRIM * HUSH, ctx.currentTime, 0.08);
    };
    // Without a recording the line is over at once, so that others can still speak.
    this.load(file).then(play, () => {
      this.files.delete(file);
      end();
    });
    return () => {
      gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02);
      source?.stop(ctx.currentTime + 0.12);
      end();
    };
  }
  private shot(near: number, pan: number) {
    const now = this.ctx?.currentTime ?? 0;
    if (near < 0.05 || this.shots >= SHOTS || now - this.lastShot < SHOT_GAP) return;
    this.lastShot = now;
    this.shots++;
    const c = FIGHT[(Math.random() * FIGHT.length) | 0];
    void this.cue(c, { near: near * 0.8, vary: 0.24, pan, done: () => void this.shots-- });
  }
  /** Something happened on the map. `pan` is -1 at the left edge of the view and 1 at the right. */
  happen(e: { type: string }, near: number, pan = 0) {
    if (e.type === "round") this.shot(near, pan * 0.6 + (Math.random() - 0.5) * 0.3);
    else if (e.type === "ships") void this.cue(SHIPS);
    else if (MAP[e.type])
      void this.cue(MAP[e.type], { near: Math.max(near, 0.25), vary: 0.1, pan: pan * 0.6 });
  }
  private level(bed: Bed, to: number) {
    this.beds
      .get(bed)
      ?.gain.setTargetAtTime(Math.min(to, 1) * BEDS[bed].gain, (this.ctx as AudioContext).currentTime, 0.5);
  }
  update(
    session: Session,
    camera: Camera,
    near: Near,
    sea: number,
    muted: boolean,
    menu: boolean,
    dt: number,
  ) {
    if (!this.ctx) return;
    const loud = muted || document.hidden ? 0 : this.volume * (menu ? 0.4 : 1);
    this.out.gain.setTargetAtTime(loud, this.ctx.currentTime, 0.15);
    const running = !session.paused && !session.over;
    const close = Math.min(24 / camera.distance, 1);
    const { sky, region } = session.hud;
    const third = session.catalog.cols / 3;
    // It fades with the distance to the edge of the storm.
    const off = Math.max(region * third - camera.target.x, camera.target.x - (region + 1) * third, 0);
    const here = 0.08 + 0.92 * Math.exp(-off / 5);
    if (running) this.meet(session, camera, near, menu, dt);
    let [tanks, trucks, battle] = [0, 0, 0];
    if (running) {
      const moving = session.catalog.states.indexOf("moving");
      for (const u of session.units.values())
        if (u.state === moving) {
          const n = near(u.x, u.z) ** 2;
          if (u.arm === 0) tanks += n;
          else trucks += n;
        }
      for (const c of session.columns.values()) trucks += near(c.x, c.z) ** 2 * 0.3;
      for (const b of session.battles) battle = Math.max(battle, near(b.x, b.z));
    }
    this.level("wind", 0.4 + 0.3 * close);
    this.level("shore", sea * close);
    this.level("storm", sky === STORM ? here : 0);
    this.level("rain", sky === RAIN ? here : 0);
    this.level("tanks", Math.min(tanks, 1) * close);
    this.level("trucks", Math.min(trucks, 1) * close);
    this.level("battle", battle);
    // The set in the tent: clear over the whole map, almost lost among the guns.
    this.level("radio", menu ? 0 : (1 - close * 0.75) * (1 - battle * 0.5));
    if (!running || menu) return;
    if ((this.nextPlane -= dt) < 0) {
      this.nextPlane = 25 + Math.random() * 45;
      if (sky < STORM && session.battles.length)
        void this.cue(PLANE, { near: 0.4 + battle * 0.6, vary: 0.1 });
    }
    if ((this.nextThunder -= dt) < 0) {
      this.nextThunder = 9 + Math.random() * 16;
      if (sky === RAIN) void this.cue(THUNDER, { near: here, vary: 0.15 });
    }
  }
}
