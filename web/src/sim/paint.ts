// Colours each hex for the layer in view: red, green, blue and strength, with the colour already multiplied by it.
// The big map and the small one both draw from this.
import { FED, GOING, HELD, KINDS, TAKEN, type Layer } from "../data/layers.ts";
import { sided } from "../data/look.ts";
import type { Grid } from "./hex.ts";
import type { Session } from "./session.ts";
import { type Holders, Territory } from "./territory.ts";

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as unknown as Rgb;
const [HOLDS, TAKES, DRIVES, FEEDS, SOILS] = [HELD, TAKEN, GOING, FED, KINDS].map((list) => list.map(rgb));
/** Strength inside a side's ground, and along its border. */
const [INSIDE, BORDER] = [0.42, 0.78];
/** Strength of ground that has just changed hands. */
const FRESH = 0.72;

export class Paint {
  readonly pixels: Uint8Array;
  private terrain: Uint8Array;
  private road: Uint8Array;
  private track: Uint8Array;
  private session: Session;
  private grid: Grid;

  constructor(session: Session, grid: Grid) {
    this.session = session;
    this.grid = grid;
    const hexes = grid.cols * grid.rows;
    this.pixels = new Uint8Array(hexes * 4);
    [this.terrain, this.road, this.track] = (["terrain", "road", "track"] as const).map((l) =>
      session.core.layer(l),
    );
  }

  draw(layer: Layer) {
    this.pixels.fill(0);
    if (layer === "held") this.held();
    else if (layer === "fed") this.fed();
    else if (layer === "sky") this.sky();
    else if (layer !== "plan") this.still(layer);
    return this.pixels;
  }
  private dab(hex: number, [r, g, b]: Rgb, strength: number) {
    this.pixels.set([r * strength, g * strength, b * strength, 255 * strength], hex * 4);
  }
  /** Layers that never change. */
  private still(layer: "ground" | "going") {
    const { terrain, road, track } = this;
    const kinds = this.session.catalog.terrain;
    for (let h = 0; h < terrain.length; h++) {
      if (!terrain[h]) continue;
      if (layer === "ground") this.dab(h, SOILS[terrain[h]], 0.75);
      else {
        const cost = kinds[terrain[h]].motor;
        const step = road[h] || track[h] ? 0 : !cost ? 3 : cost > 2 ? 2 : 1;
        this.dab(h, DRIVES[step], 0.6);
      }
    }
  }
  private fed() {
    const near = this.session.core.layer("fed");
    const [edge, close] = FEEDS;
    for (let h = 0; h < near.length; h++) {
      if (!near[h] || !this.terrain[h]) continue;
      const t = (near[h] - 55) / 200;
      const mix = edge.map((v, i) => v + (close[i] - v) * t) as unknown as Rgb;
      this.dab(h, mix, 0.45 + 0.25 * t);
    }
  }
  /** The sky, over land and sea: the more one side has of it, the stronger its colour. */
  private sky() {
    const { side, core } = this.session;
    const share = core.layer("sky");
    for (let h = 0; h < share.length; h++) {
      if (!share[h]) continue;
      const ours = (share[h] - 1) / 254;
      const whose = ours > 0.5 ? side % 2 : 1 - (side % 2);
      this.dab(h, sided(HOLDS, whose), 0.12 + Math.abs(ours - 0.5) * 1.1);
    }
  }
  /** Each side's ground, and brighter what it took in the last week. */
  private held() {
    const { territory } = this.session;
    territory.look();
    this.sides(territory.side, (h) => territory.taken(h));
  }
  /** The same for a moment of a war that is over. */
  film(now: Holders, before: Holders) {
    this.films ??= [new Territory(this.session), new Territory(this.session)];
    const [is, was] = this.films;
    is.look(now);
    was.look(before);
    this.pixels.fill(0);
    this.sides(is.side, (h) => was.side[h] >= 0 && was.side[h] !== is.side[h]);
    return this.pixels;
  }
  private films: [Territory, Territory] | null = null;
  private sides(side: Int8Array, fresh: (hex: number) => boolean) {
    const { grid, terrain } = this;
    for (let h = 0; h < side.length; h++) {
      if (side[h] < 0) continue;
      const r = Math.floor(h / grid.cols);
      const c = h % grid.cols;
      const odd = r & 1;
      const around = [
        [c - 1, r],
        [c + 1, r],
        [c - 1 + odd, r - 1],
        [c + odd, r - 1],
        [c - 1 + odd, r + 1],
        [c + odd, r + 1],
      ];
      const border = around.some(([x, y]) => {
        const n = grid.hex(x, y);
        return n >= 0 && terrain[n] > 0 && side[n] !== side[h];
      });
      const taken = fresh(h);
      this.dab(h, sided(taken ? TAKES : HOLDS, side[h]), taken ? FRESH : border ? BORDER : INSIDE);
    }
  }
}
