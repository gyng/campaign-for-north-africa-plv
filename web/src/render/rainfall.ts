// Where rain is drawn. By the rules it reaches a hundred kilometres inland. Rain over empty desert only looks wrong,
// so it is drawn over the sea and the green hills, and over desert just around the units that stand in it.
// In a wet country it falls everywhere.
import * as THREE from "three";
import type { Core } from "../sim/core.ts";
import type { Grid } from "../sim/hex.ts";
import type { Shown } from "./march.ts";

/** As in the rules, `rain_reach`. */
const REACH = 12;
/** Hexes around a unit where it rains, and where that has faded out. */
const [FULL, NONE] = [2.5, 6];
/** Seconds between looks, and how much of the way it goes each time. */
const [EVERY, EASE] = [0.2, 0.12];
const [SEA, ROUGH, MOUNTAIN, DELTA] = [0, 3, 4, 7];
/** Rough ground this near to the mountains is their green foot. Elsewhere it is desert. */
const FOOT = 9;
const ROW = 0.8660254;

export class Rainfall {
  readonly map: THREE.DataTexture;
  private always: Float32Array;
  private near: Float32Array;
  private now: Float32Array;
  private wait = 0;
  private cols: number;

  constructor(core: Core, { cols, rows }: Grid) {
    this.cols = cols;
    const [terrain, far] = [core.layer("terrain"), core.layer("fromSea")];
    const heights = [...terrain.keys()].filter((h) => terrain[h] === MOUNTAIN);
    const foot = (h: number) =>
      heights.some(
        (m) => Math.hypot((h % cols) - (m % cols), Math.floor(h / cols) - Math.floor(m / cols)) < FOOT,
      );
    const green = (h: number) =>
      terrain[h] === SEA ||
      terrain[h] === MOUNTAIN ||
      terrain[h] === DELTA ||
      (terrain[h] === ROUGH && foot(h));
    const wet = core.catalog.theatres[core.catalog.theatre].look !== "desert";
    this.always = Float32Array.from(terrain, (_, h) => (wet || (green(h) && far[h] <= REACH) ? 1 : 0));
    this.near = Float32Array.from(far, (d) => THREE.MathUtils.clamp((REACH + 1.5 - d) / 3, 0, 1));
    this.now = this.always.slice();
    this.map = new THREE.DataTexture(new Uint8Array(cols * rows), cols, rows, THREE.RedFormat);
    this.map.magFilter = this.map.minFilter = THREE.LinearFilter;
    this.map.unpackAlignment = 1;
    this.write();
  }
  private write() {
    const pixels = this.map.image.data as Uint8Array;
    for (let h = 0; h < pixels.length; h++) pixels[h] = this.now[h] * 255;
    this.map.needsUpdate = true;
  }
  /** `units` are the ones in sight, so that rain gives no hidden unit away. */
  update(dt: number, raining: boolean, units: Iterable<Shown>) {
    if (!raining || (this.wait -= dt) > 0) return;
    this.wait = EVERY;
    const { always, near, now, cols } = this;
    const want = always.slice();
    for (const u of units) {
      const middle = Math.round(u.z / ROW);
      for (let r = Math.max(0, middle - 7); r <= middle + 7 && r * cols < want.length; r++) {
        for (let c = Math.max(0, Math.floor(u.x) - 6); c <= Math.min(cols - 1, u.x + 7); c++) {
          const off = Math.hypot(c + (r & 1) / 2 - u.x, r * ROW - u.z);
          const h = r * cols + c;
          want[h] = Math.max(want[h], near[h] * (1 - THREE.MathUtils.smoothstep(off, FULL, NONE)));
        }
      }
    }
    for (let h = 0; h < now.length; h++) now[h] += (want[h] - now[h]) * EASE;
    this.write();
  }
}
