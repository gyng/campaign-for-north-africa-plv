// How a sheet of newspaper moves when it is unfolded, turned over and folded up. It is a net of points like the flags, but
// paper does not stretch, hardly gives way on the slant, and bends easily only along its two folds.
// The sheet is 1 wide. x runs to the right, y down and z towards the eye. Flat, it lies on the table at z = 0.

/** Points across and down. Odd, so that the folds run along points. */
export const NET = 25;
const MIDDLE = (NET - 1) / 2;
/** Half of the room between two layers of a folded sheet. */
const GAP = 0.013;
const [RATE, PULLS] = [90, 7];
/** The table pulls it down, and the air holds it back. */
const [WEIGHT, KEEP] = [3.2, 0.972];
/** Seconds: a folded paper comes in, opens, a leaf goes over, and a paper is folded away. */
const [COME, UNFOLD, OVER, AWAY] = [0.3, 0.85, 0.85, 0.5];
export type Move = "open" | "next" | "last" | "close";

const ease = (t: number) => {
  const x = Math.min(Math.max(t, 0), 1);
  return x * x * (3 - 2 * x);
};
/** Comes to rest a little beyond the end and back, as a hand does. */
const settle = (t: number) => {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.2 * t) * Math.cos(5.6 * t) * (1 - t ** 4);
};

export class Broadsheet {
  readonly at = new Float32Array(NET * NET * 3);
  /** The way each point faces, and how deep it lies in a bend. */
  readonly face = new Float32Array(NET * NET * 4);
  /** 0 when nothing can be seen of it any more. */
  shown = 1;
  over = false;
  private was = new Float32Array(NET * NET * 3);
  private ends: Int32Array;
  private pulls: Float32Array;
  private time = 0;
  private rest = 0;
  private move: Move;
  private tall: number;
  /** A folded paper waits here until what is printed on it is known. */
  private held: boolean;
  /** From the middle of the page to the middle of the view, where a folded paper is held. */
  private rise: number;

  /** `tall` is its height as a share of its width. */
  constructor(move: Move, tall: number, rise = 0) {
    this.rise = rise;
    this.move = move;
    this.tall = tall;
    this.held = move === "open";
    const [ends, pulls]: number[][] = [[], []];
    const [dx, dy] = [1 / (NET - 1), tall / (NET - 1)];
    const tie = (a: number, i: number, j: number, stiff: number) => {
      if (i < 0 || i >= NET || j >= NET) return;
      const [x, y] = [(i - (a % NET)) * dx, (j - Math.floor(a / NET)) * dy];
      ends.push(a * 3, (j * NET + i) * 3);
      pulls.push(Math.hypot(x, y), stiff / 2);
    };
    for (let j = 0; j < NET; j++)
      for (let i = 0; i < NET; i++) {
        const a = j * NET + i;
        tie(a, i + 1, j, 1);
        tie(a, i, j + 1, 1);
        tie(a, i + 1, j + 1, 0.8);
        tie(a, i - 1, j + 1, 0.8);
        // Stiff against bending, but not where it has been folded.
        tie(a, i + 2, j, i + 1 === MIDDLE ? 0 : 0.35);
        tie(a, i, j + 2, j + 1 === MIDDLE ? 0 : 0.35);
        tie(a, i + 4, j, i < MIDDLE && i + 4 > MIDDLE ? 0 : 0.2);
        tie(a, i, j + 4, j < MIDDLE && j + 4 > MIDDLE ? 0 : 0.2);
      }
    [this.ends, this.pulls] = [new Int32Array(ends), new Float32Array(pulls)];
    for (let k = 0; k < NET * NET; k++) this.at.set(this.aim(k), k * 3);
    this.was.set(this.at);
    this.turn();
  }

  /** The page has been printed, and may be opened. */
  release(tall = this.tall) {
    if (tall !== this.tall) {
      const by = tall / this.tall;
      // The page got longer while it lay there folded.
      for (let k = 1; k < this.at.length; k += 3)
        [this.at[k], this.was[k]] = [this.at[k] * by, this.was[k] * by];
      for (let k = 0; k < this.ends.length; k += 2) {
        const [a, b] = [this.ends[k] / 3, this.ends[k + 1] / 3];
        const across = ((b % NET) - (a % NET)) / (NET - 1);
        const down = ((Math.floor(b / NET) - Math.floor(a / NET)) / (NET - 1)) * tall;
        this.pulls[k] = Math.hypot(across, down);
      }
      this.tall = tall;
    }
    this.held = false;
  }
  /** Lets some seconds go by. */
  go(seconds: number) {
    this.rest = Math.min(this.rest + seconds * RATE, 7);
    for (; this.rest >= 1 && !this.over; this.rest--) this.step();
    this.turn();
  }

  /** Where the hands want a point to be: folded along both folds, in the air, and turned a little. */
  private folded(
    k: number,
    side: number,
    foot: number,
    lift: number,
    lean: number,
  ): [number, number, number] {
    const [x, y] = [(k % NET) / (NET - 1) - 0.5, (Math.floor(k / NET) / (NET - 1) - 0.5) * this.tall];
    // The lower half goes behind, and then the right half comes over the left one.
    const [y1, z1] = y > 0 ? [y * Math.cos(foot), -y * Math.sin(foot) - GAP * (1 - Math.cos(foot))] : [y, 0];
    const [sin, cos] = [Math.sin(side), Math.cos(side)];
    // Layers lie on each other, not in each other.
    const [x2, z2] = x > 0 ? [x * cos - z1 * sin, x * sin + z1 * cos + 2 * GAP * (1 - cos)] : [x, z1];
    // The middle of what can be seen stays in the middle.
    const [mx, my] = [x2 + 0.125 * (1 - cos), y1 + this.tall * 0.125 * (1 - Math.cos(foot))];
    return [mx * Math.cos(lean) - my * Math.sin(lean), mx * Math.sin(lean) + my * Math.cos(lean), z2 + lift];
  }
  private aim(k: number): [number, number, number] {
    const { move, time, tall } = this;
    if (move === "open") {
      const come = ease(time / COME);
      const t = (time - COME) / UNFOLD;
      const [side, foot] = [settle(t * 1.45), settle((t - 0.22) * 1.35)];
      const to = this.folded(
        k,
        Math.PI * (1 - side),
        Math.PI * (1 - foot),
        0.232 * (1 - ease(t)),
        -0.1 * (1 - ease(t * 1.4)),
      );
      to[1] += (1 - come) * 0.7 + this.rise * (1 - ease(t * 1.3));
      return to;
    }
    if (move === "close") {
      const t = time / AWAY;
      const gone = ease((t - 0.5) / 0.5);
      const to = this.folded(
        k,
        Math.PI * ease((t - 0.36) * 1.9),
        Math.PI * ease(t * 2.1),
        0.18 * ease(t * 2),
        0.16 * ease(t),
      );
      to[1] += gone * 0.75 + this.rise * ease(t * 1.6);
      return to;
    }
    // A hand takes the outer edge below the middle, lifts it over and carries the leaf off.
    const way = move === "next" ? 1 : -1;
    const [x, y] = [(k % NET) / (NET - 1) - 0.5, (Math.floor(k / NET) / (NET - 1) - 0.5) * tall];
    const t = Math.min(time / OVER, 1);
    const far = ease(t) * 0.55 + t * t * 1.9;
    return [
      x - way * far,
      y - 0.1 * Math.sin(Math.PI * t),
      0.42 * Math.sin(Math.PI * Math.min(t * 1.25, 1)) + 0.02,
    ];
  }
  /** How firmly a point is held to where the hands want it. */
  private grip(k: number): number {
    const { move, time } = this;
    const [i, j] = [(k % NET) / (NET - 1), Math.floor(k / NET) / (NET - 1)];
    if (move === "open") {
      const flat = ease((time - COME - UNFOLD * 0.6) / (UNFOLD * 0.4));
      // Two hands at the sides. In the end it lies as it will be read.
      const hands = Math.abs(i - 0.5) > 0.4 ? 0.3 : 0.07;
      return time < COME || this.held ? 0.5 : hands + (1 - hands) * flat;
    }
    if (move === "close") return Math.abs(i - 0.5) > 0.4 ? 0.45 : 0.3;
    const outer = move === "next" ? 1 - i : i;
    if (outer < 0.1) return 0.55 * Math.exp(-(((j - 0.62) / 0.4) ** 2));
    // The other edge stays put until the leaf is over.
    return 0;
  }

  private step() {
    const { at, was, ends, pulls, move } = this;
    const dt = 1 / RATE;
    if (!this.held || this.time < COME) this.time += dt;
    const turning = move === "next" || move === "last";
    for (let k = 0; k < at.length; k += 3) {
      for (let n = 0; n < 3; n++) {
        const now = at[k + n];
        at[k + n] = now + (now - was[k + n]) * KEEP - (n === 2 && turning ? WEIGHT * dt * dt : 0);
        was[k + n] = now;
      }
      const grip = this.grip(k / 3);
      if (!grip) continue;
      const to = this.aim(k / 3);
      for (let n = 0; n < 3; n++) at[k + n] += (to[n] - at[k + n]) * grip;
    }
    // The bound edge, for as long as it is held down.
    const bound = move === "next" ? 0 : NET - 1;
    const hold = turning && this.time < OVER * 0.42;
    for (let n = 0; n < PULLS; n++) {
      for (let i = 0; i < ends.length; i += 2) {
        const a = ends[i];
        const b = ends[i + 1];
        const x = at[b] - at[a];
        const y = at[b + 1] - at[a + 1];
        const z = at[b + 2] - at[a + 2];
        const p = (1 - pulls[i] / (Math.sqrt(x * x + y * y + z * z) || 1)) * pulls[i + 1];
        at[a] += x * p;
        at[a + 1] += y * p;
        at[a + 2] += z * p;
        at[b] -= x * p;
        at[b + 1] -= y * p;
        at[b + 2] -= z * p;
      }
      if (hold)
        for (let j = 0; j < NET; j++)
          at.set([bound / (NET - 1) - 0.5, (j / (NET - 1) - 0.5) * this.tall, 0], (j * NET + bound) * 3);
    }
    if (turning) for (let k = 2; k < at.length; k += 3) if (at[k] < 0.002) at[k] = 0.002;
    const { time } = this;
    if (move === "open") this.over = time >= COME + UNFOLD;
    else if (move === "close") {
      this.shown = 1 - ease((time / AWAY - 0.62) / 0.38);
      this.over = time >= AWAY;
    } else {
      this.shown = 1 - ease((time / OVER - 0.8) / 0.2);
      this.over = time >= OVER;
    }
  }
  private turn() {
    const { at, face } = this;
    for (let j = 0; j < NET; j++)
      for (let i = 0; i < NET; i++) {
        const k = (j * NET + i) * 3;
        const [l, r] = [i ? k - 3 : k, i + 1 < NET ? k + 3 : k];
        const [u, d] = [j ? k - NET * 3 : k, j + 1 < NET ? k + NET * 3 : k];
        const [ax, ay, az] = [at[r] - at[l], at[r + 1] - at[l + 1], at[r + 2] - at[l + 2]];
        const [bx, by, bz] = [at[d] - at[u], at[d + 1] - at[u + 1], at[d + 2] - at[u + 2]];
        const [nx, ny, nz] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
        const all = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        // Below its neighbours is in a bend. Only what lies between two of them counts.
        const bend = (a: number, b: number) =>
          a === k || b === k
            ? 0
            : (at[k] - (at[a] + at[b]) / 2) * nx +
              (at[k + 1] - (at[a + 1] + at[b + 1]) / 2) * ny +
              (at[k + 2] - (at[a + 2] + at[b + 2]) / 2) * nz;
        face.set([nx / all, ny / all, nz / all, ((bend(l, r) + bend(u, d)) / all) * NET], (j * NET + i) * 4);
      }
  }
}
