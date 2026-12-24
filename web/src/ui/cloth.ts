// A cloth lying on a table: points held together by threads, which a hand can push about.
export const [COLS, ROWS] = [30, 18];
const COUNT = COLS * ROWS;
/** How much speed is left after a step, and how hard the table holds the cloth where it lay. */
const [GLIDE, HOLD] = [0.84, 0.006];
/** How far around the pointer the cloth follows it. */
const HAND = 38;
/** A step where no point moves more than this is rest. */
const STILL = 0.012;

export type Spread = { x: number; y: number; wide: number; high: number; tilt: number };

/** Creases it always falls back into. */
const crease = (u: number, v: number) =>
  Math.max(0, Math.sin(u * 9 + v * 4.2 + Math.sin(v * 5) * 0.8)) ** 2 * 7 +
  Math.max(0, Math.sin(u * 4.1 - v * 7.3 + 1.2)) ** 3 * 9 +
  // The far corner never lies quite flat.
  Math.max(0, u + v - 1.55) ** 2 * 60;

export class Cloth {
  /** x, y and height of each point. */
  readonly at = new Float32Array(COUNT * 3);
  private old = new Float32Array(COUNT * 3);
  private home = new Float32Array(COUNT * 3);
  /** The first place of two points in `at`, and the distance they keep. */
  private ends: Int32Array;
  private long: Float32Array;
  private calm = 0;

  constructor({ x, y, wide, high, tilt }: Spread) {
    const { home, at, old } = this;
    const [ends, long]: number[][] = [[], []];
    const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
    for (let i = 0; i < COUNT; i++) {
      const [u, v] = [(i % COLS) / (COLS - 1), Math.floor(i / COLS) / (ROWS - 1)];
      const [px, py] = [(u - 0.5) * wide, (v - 0.5) * high];
      const up = crease(u, v);
      home.set([x + c * px - s * py, y + s * px + c * py, up], i * 3);
      // It comes down loose, a little short of where it ends up.
      const loose = 1 - 0.1 * u;
      at.set(
        [x + (c * px - s * py) * loose - 8 * u, y + (s * px + c * py) * loose - 5 * u, up * 2 + 10 * u],
        i * 3,
      );
    }
    old.set(at);
    const tie = (a: number, b: number) => {
      ends.push(a * 3, b * 3);
      long.push(Math.hypot(...[0, 1, 2].map((k) => home[a * 3 + k] - home[b * 3 + k])));
    };
    for (let r = 0; r < ROWS; r++)
      for (let q = 0; q < COLS; q++) {
        const i = r * COLS + q;
        if (q + 1 < COLS) tie(i, i + 1);
        if (r + 1 < ROWS) tie(i, i + COLS);
        if (q + 1 < COLS && r + 1 < ROWS) tie(i, i + COLS + 1);
        if (q && r + 1 < ROWS) tie(i, i + COLS - 1);
      }
    [this.ends, this.long] = [new Int32Array(ends), new Float32Array(long)];
  }

  /** A hand passes over it from one spot to the next. True if it touched the cloth. */
  push(x: number, y: number, dx: number, dy: number) {
    const { at } = this;
    const fast = Math.hypot(dx, dy);
    const part = Math.min(fast, 14) / (fast || 1);
    let hit = false;
    for (let i = 0; i < COUNT * 3; i += 3) {
      const away = Math.hypot(at[i] - x, at[i + 1] - y);
      if (away > HAND) continue;
      hit = true;
      const grip = (1 - away / HAND) ** 2 * part * 0.95;
      at[i] += dx * grip;
      at[i + 1] += dy * grip;
      at[i + 2] += fast * part * grip * 0.4;
    }
    if (hit) this.calm = 0;
    return hit;
  }

  /** One step. False once it lies still. */
  step() {
    const { at, old, home, ends, long } = this;
    for (let i = 0; i < at.length; i++) {
      const now = at[i];
      at[i] = now + (now - old[i]) * GLIDE + (home[i] - now) * HOLD;
      old[i] = now;
    }
    for (let k = 0; k < 4; k++)
      for (let t = 0; t < long.length; t++) {
        const i = ends[t * 2];
        const j = ends[t * 2 + 1];
        const dx = at[j] - at[i];
        const dy = at[j + 1] - at[i + 1];
        const dz = at[j + 2] - at[i + 2];
        const off = (1 - long[t] / (Math.sqrt(dx * dx + dy * dy + dz * dz) || 1)) * 0.3;
        at[i] += dx * off;
        at[i + 1] += dy * off;
        at[i + 2] += dz * off;
        at[j] -= dx * off;
        at[j + 1] -= dy * off;
        at[j + 2] -= dz * off;
      }
    // The table is under it.
    for (let i = 2; i < at.length; i += 3) at[i] = Math.max(at[i], 0);
    // Counted at the end, because its weight and the threads always pull a little against each other.
    let most = 0;
    for (let i = 0; i < at.length; i++) most = Math.max(most, Math.abs(at[i] - old[i]));
    this.calm = most < STILL ? this.calm + 1 : 0;
    return this.calm < 10;
  }
}
