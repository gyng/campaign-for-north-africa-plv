// How a group moves: its middle glides after the sim, and leaves a trail that the others follow.
export type Shown = { x: number; z: number; turn: number; pace: number };

const STEP = 0.05;
const LONG = 3.6;
export const between = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

export class March implements Shown {
  x: number;
  z: number;
  turn: number;
  /** How far it still has to glide, so zero when it stands. */
  pace = 0;
  /** Hexes in a second. */
  speed = 0;
  /** Counts up whenever it was put somewhere else at once. */
  jumps = 0;
  private mx: number;
  private mz: number;
  /** Places behind it, the newest last. */
  private trail: [number, number][] = [];

  constructor(x: number, z: number, turn: number) {
    [this.x, this.z, this.turn] = [x, z, turn];
    [this.mx, this.mz] = [x, z];
    this.lay();
  }
  private lay() {
    const [c, s] = [Math.cos(this.turn), Math.sin(this.turn)];
    this.trail = [LONG, 0].map((far) => [this.x - c * far, this.z + s * far]);
  }
  /** Two springs in a row round off the corners of the sim's hexes. */
  follow(x: number, z: number, dt: number, haste: number) {
    const far = Math.hypot(x - this.x, z - this.z);
    if (far > 3) {
      [this.x, this.z, this.mx, this.mz, this.speed, this.pace] = [x, z, x, z, 0, 0];
      this.jumps++;
      this.lay();
      return;
    }
    if (dt <= 0) return;
    const k = 1 - Math.exp(-dt * 4.5 * haste);
    this.mx += (x - this.mx) * k;
    this.mz += (z - this.mz) * k;
    const [dx, dz] = [(this.mx - this.x) * k, (this.mz - this.z) * k];
    this.x += dx;
    this.z += dz;
    this.pace = far;
    const went = Math.hypot(dx, dz) / dt;
    this.speed += (went - this.speed) * (1 - Math.exp(-dt * 6));
    if (went > 0.02) this.turn += between(this.turn, Math.atan2(-dz, dx)) * (1 - Math.exp(-dt * 5 * haste));
    const [lx, lz] = this.trail[this.trail.length - 1];
    if (Math.hypot(this.x - lx, this.z - lz) > STEP) {
      this.trail.push([this.x, this.z]);
      if (this.trail.length > LONG / STEP + 2) this.trail.shift();
    }
  }
  /** A place on the trail this far back, and which way it runs there. Below zero is ahead. */
  back(far: number): [x: number, z: number, turn: number] {
    if (far <= 0) return [this.x - Math.cos(this.turn) * far, this.z + Math.sin(this.turn) * far, this.turn];
    let [px, pz] = [this.x, this.z];
    let left = far;
    for (let i = this.trail.length - 1; i >= 0; i--) {
      const [x, z] = this.trail[i];
      const long = Math.hypot(px - x, pz - z);
      if (long > 1e-5 && (left <= long || i === 0)) {
        const t = left / long;
        return [px + (x - px) * t, pz + (z - pz) * t, Math.atan2(z - pz, px - x)];
      }
      left -= long;
      [px, pz] = [x, z];
    }
    return [px, pz, this.turn];
  }
}
