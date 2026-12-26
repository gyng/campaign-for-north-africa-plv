// The land and sea on the table, worked out from the sim's hexes. What we cannot see is darker.
import * as THREE from "three";
import { landOf } from "../data/look.ts";
import type { Core } from "../sim/core.ts";
import type { Grid } from "../sim/hex.ts";
import { bake, baking, type Land, prepare } from "./land/bake.ts";
import { frameOf, type Point } from "./land/frame.ts";
import { grain, graining } from "./land/grain.ts";
import { surface } from "./land/surface.ts";
import { Rainfall } from "./rainfall.ts";
import { tiles } from "./land/tiles.ts";
import { SQUARE } from "./print/sheet.ts";
import { Ways } from "./land/ways.ts";

/** How fast the fog of war follows what we see. */
const FADE = 5;

export class Ground {
  readonly mesh: THREE.Group;
  readonly width: number;
  readonly depth: number;
  readonly ways: Ways;
  readonly land: Land;
  private fog: THREE.DataTexture;
  private paint: THREE.DataTexture;
  /** What was last asked for, and the hexes still on their way there. */
  private aim: Uint8Array;
  private camps = new Map<string, Point>();
  private last: Uint8Array | null = null;
  private seen: Float32Array;
  private fading = new Set<number>();
  private cols: number;
  /** From which stage the ice bears an army, and how many hexes from the land. */
  private bears: [from: number, reach: number];
  /** The noise that clouds and their shadows share. */
  readonly dots: THREE.Texture;
  /** How far a spot is from the edge of its field, where a country has hedges. */
  readonly edge?: (x: number, z: number) => number;
  readonly rainfall: Rainfall;
  readonly uniforms = {
    time: { value: 0 },
    fog: { value: null as THREE.Texture | null },
    size: { value: new THREE.Vector2() },
    /** The layer painted over the land, and how much of it shows. */
    paint: { value: null as THREE.Texture | null },
    painted: { value: 0 },
    /** 1 for a printed map. */
    flatmap: { value: 0 },
    /** 1 when the print shows, also where it only lies over the land. */
    overprint: { value: 0 },
    /** Hexes in a square of its grid, and its degrees: at the west and north edge, then hexes in one. */
    squares: { value: 12.5 },
    degrees: { value: new THREE.Vector4() },
    /** Hides the fog, for the menu. */
    clear: { value: 0 },
    /** How strong the storm is, and the band of the map it covers. */
    storm: { value: new THREE.Vector3(0, 0, 0) },
    /** Where rain may be drawn. */
    falls: { value: null as THREE.Texture | null },
    /** How bright the west and the east are, beside what is under the camera: the sun rises in the east first. */
    dawn: { value: new THREE.Vector2(1, 1) },
    /** The same for rain. */
    shower: { value: new THREE.Vector3(0, 0, 0) },
    /** Above 1, woods give way to painted ones nearer to the camera, so that they hide less of the print. */
    thin: { value: 1 },
    /** How far the leaves have turned, and how much snow lies. */
    season: { value: new THREE.Vector2() },
    /** From which height snow lies in a warm country, and how much. */
    caps: { value: new THREE.Vector2() },
    /** How far from the land the water is frozen, in hexes, and how much of the rivers is. */
    ice: { value: new THREE.Vector2() },
  };

  constructor(core: Core, grid: Grid, renderer: THREE.WebGLRenderer) {
    this.width = grid.cols;
    this.depth = grid.rows * grid.row;
    this.cols = grid.cols;
    this.bears = core.catalog.theatres[core.catalog.theatre].ice;
    const { green } = landOf(core.catalog.theatres[core.catalog.theatre]);
    const prepared = prepare(renderer, [...baking(!!green), ...graining(!!green)]);
    this.ways = new Ways(core, grid);
    const frame = frameOf(grid);
    this.land = bake(renderer, core, grid, frame, this.ways);
    const { land } = this;
    this.ways.rails.drain((x, z) => land.bank(x, z, true) > 0.05 && this.height(x, z) > 0.012);

    // Two texels to a hex, so the half step of every other row fits.
    const hexes = grid.cols * grid.rows;
    this.seen = new Float32Array(hexes).fill(1);
    this.aim = new Uint8Array(hexes).fill(1);
    this.fog = new THREE.DataTexture(
      new Uint8Array(hexes * 2).fill(255),
      grid.cols * 2,
      grid.rows,
      THREE.RedFormat,
    );
    this.fog.magFilter = this.fog.minFilter = THREE.LinearFilter;
    this.fog.needsUpdate = true;
    this.uniforms.fog.value = this.fog;
    this.paint = new THREE.DataTexture(new Uint8Array(hexes * 8), grid.cols * 2, grid.rows);
    this.paint.magFilter = this.paint.minFilter = THREE.LinearFilter;
    this.paint.needsUpdate = true;
    this.uniforms.paint.value = this.paint;
    this.uniforms.size.value.set(this.width, this.depth);
    const { sheet } = core.catalog;
    this.uniforms.squares.value = SQUARE / sheet.km;
    this.uniforms.degrees.value.set(sheet.west, sheet.north, sheet.lon, sheet.lat);
    this.rainfall = new Rainfall(core, grid);
    this.uniforms.falls.value = this.rainfall.map;
    const small = grain(renderer, green);
    prepared();
    this.dots = small.dots;
    this.edge = small.edge;
    this.mesh = tiles(frame, this.land.tall, surface(this.land, small, this.uniforms));
  }

  height(x: number, z: number) {
    return this.land.height.at(x, z);
  }

  /** Where the tents of a dump in this hex stand: near its middle, dry, and off the railway. */
  camp(x: number, z: number): Point {
    const key = `${x},${z}`;
    let spot = this.camps.get(key);
    if (!spot) {
      const { lines, yards } = this.ways.rails;
      const rails = [...lines, ...yards.flatMap((y) => y.tracks)]
        .flat()
        .filter(([px, pz]) => Math.abs(px - x) < 1 && Math.abs(pz - z) < 1);
      const room = ([sx, sz]: Point) => {
        // A tent takes some room, so it stays away from the bank as well.
        const bank = this.land.bank(sx, sz, true);
        const dry = this.height(sx, sz) > 0.012 && bank > 0.03;
        return dry ? Math.min(0.2, bank, ...rails.map(([px, pz]) => Math.hypot(px - sx, pz - sz))) : 0;
      };
      const spots: Point[] = [[x + 0.34, z + 0.3]];
      for (const r of [0.45, 0.58])
        for (let k = 0; k < 12; k++) spots.push([x + r * Math.cos(k * 0.5236), z + r * Math.sin(k * 0.5236)]);
      spot = spots.reduce((best, s) => (room(s) > room(best) ? s : best));
      this.camps.set(key, spot);
    }
    return spot;
  }

  /** Autumn and snow, where there are any. The first snow of 1941 fell in October, and the frost came in November. */
  date(today: Date, stage: number) {
    const { green } = this.land.country;
    if (green?.snowline) {
      const day = (today.getTime() - Date.UTC(today.getUTCFullYear(), 0, 1)) / 86400000;
      const { smoothstep } = THREE.MathUtils;
      // It melts from below.
      const line = green.snowline + 0.75 * smoothstep(day, 30, 90);
      const lies = Math.max(
        1 - smoothstep(day, ...(green.thaw ?? [95, 120])),
        green.falls ? smoothstep(day, ...green.falls) : 0,
      );
      // On the highest mountains some never goes.
      if (green.firn)
        this.uniforms.caps.value.set(THREE.MathUtils.lerp(green.firn, Math.min(line, green.firn), lies), 1);
      else this.uniforms.caps.value.set(line, lies);
    }
    if (green?.leaves) {
      const day = (today.getTime() - Date.UTC(today.getUTCFullYear(), 0, 1)) / 86400000;
      this.uniforms.season.value.set(1 - THREE.MathUtils.smoothstep(day, ...green.leaves), 0);
    }
    if (!green?.seasons) return;
    // The ice grows out from the shore, and bears an army when it has come as far as the rules let one go.
    const [bears, reach] = this.bears;
    if (bears) {
      const grown = THREE.MathUtils.clamp((stage + 5) / (bears + 5), 0, 1);
      this.uniforms.ice.value.set(grown < 1 ? grown * 0.9 : reach + 0.5, Math.min(grown * 2, 1));
    }
    const day = (today.getTime() - Date.UTC(today.getUTCFullYear(), 0, 1)) / 86400000;
    const { smoothstep } = THREE.MathUtils;
    const winter = Math.max(smoothstep(day, 300, 335), 1 - smoothstep(day, 70, 100));
    // South of the equator it is winter in June. By the sea at 52 degrees some snow lies on the grass, and most of it melts.
    if (this.uniforms.degrees.value.y < 0) {
      this.uniforms.season.value.set(0, 0.42 * smoothstep(day, 140, 170) * (1 - smoothstep(day, 250, 270)));
      return;
    }
    this.uniforms.season.value.set(smoothstep(day, 235, 285) * (day > 200 ? 1 : 0), winter);
  }

  /** Paints the hexes, or lets the paint fade when there is none. */
  colour(pixels: Uint8Array | null, on: boolean, dt: number) {
    const { painted } = this.uniforms;
    painted.value += ((on ? 1 : 0) - painted.value) * (1 - Math.exp(-dt * FADE * 2));
    if (!pixels) return;
    const { cols } = this;
    const to = new Uint32Array((this.paint.image.data as Uint8Array).buffer);
    const from = new Uint32Array(pixels.buffer);
    for (let h = 0; h < from.length; h++) {
      const row = Math.floor(h / cols);
      const at = row * cols * 2 + (h % cols) * 2 + (row & 1);
      to[at] = from[h];
      if (at + 1 < (row + 1) * cols * 2) to[at + 1] = from[h];
      // Odd rows start half a hex in, and that half belongs to their first hex.
      if (row & 1 && h % cols === 0) to[at - 1] = from[h];
    }
    this.paint.needsUpdate = true;
  }

  /** Fades the ground towards what our side sees now. Only hexes that change cost anything. */
  see(sight: Uint8Array, dt: number) {
    const { aim, seen, fading, cols } = this;
    if (sight !== this.last) {
      this.last = sight;
      for (let h = 0; h < aim.length; h++) {
        const to = sight[h] ?? 0;
        if (to === aim[h]) continue;
        aim[h] = to;
        fading.add(h);
      }
    }
    if (!fading.size) return;
    const pixels = this.fog.image.data as Uint8Array;
    const blend = 1 - Math.exp(-dt * FADE);
    for (const h of fading) {
      seen[h] += (aim[h] - seen[h]) * blend;
      if (Math.abs(aim[h] - seen[h]) < 0.004) {
        seen[h] = aim[h];
        fading.delete(h);
      }
      const row = Math.floor(h / cols);
      const at = row * cols * 2 + (h % cols) * 2 + (row & 1);
      pixels[at] = seen[h] * 255;
      if (at + 1 < (row + 1) * cols * 2) pixels[at + 1] = pixels[at];
      if (row & 1 && h % cols === 0) pixels[at - 1] = pixels[at];
    }
    this.fog.needsUpdate = true;
  }
}
