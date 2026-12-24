// The picture that all leaves are cut from: a few tiles of drawn sprays, side by side. The way of building crowns
// from small cards, and of keeping leaves from thinning out with distance, comes from our game Afterpost.
import * as THREE from "three";
import { dice } from "../noise.ts";

/** Wood and other solid things use the first tile, which has no holes. */
export const TILE = { solid: 0, broad: 1, small: 2, frond: 3, needle: 4 } as const;
const [TILES, SIZE] = [5, 128];
/** Leaves are cut where the picture is less solid than this. */
export const CUT = 0.45;

/** Where a corner of a tile is in the picture. A solid thing needs only one spot of it. */
export function spotOf(tile: number, u: number, v: number): [number, number] {
  if (!tile) return [0.5 / TILES, 0.5];
  return [(tile + 0.03 + u * 0.94) / TILES, 0.03 + v * 0.94];
}

type Pen = CanvasRenderingContext2D;
/** One leaf, from its stalk to its point, lighter on one side of its rib. */
function leaf(pen: Pen, x: number, y: number, turn: number, long: number, wide: number, light: number) {
  pen.save();
  pen.translate(x, y);
  pen.rotate(turn);
  for (const side of [-1, 1]) {
    const v = Math.round(Math.min(light * (side < 0 ? 0.88 : 1.08), 1) * 255);
    pen.fillStyle = `rgb(${v},${v},${Math.round(v * 0.94)})`;
    pen.beginPath();
    pen.moveTo(0, 0);
    pen.quadraticCurveTo(long * 0.42, side * wide * 1.5, long, 0);
    pen.lineTo(0, 0);
    pen.fill();
  }
  pen.restore();
}
/** A tuft from above: whorls that lie every way, the lower ones in the shade. */
function tuft(pen: Pen, whorls: number, blades: number, long: number, wide: number, roll: () => number) {
  for (let coat = 0; coat < 3; coat++)
    for (let i = 0; i < whorls; i++) {
      const turn = i * 2.39996 + coat * 2.1 + roll() * 0.7;
      // Thinner towards the edge, which must not look like the edge of one large leaf.
      const out = ((i + 0.3 + roll() * 0.6) / whorls) ** 0.62 * (SIZE * 0.5 - long * 1.1);
      const [x, y] = [SIZE / 2 + Math.cos(turn) * out, SIZE / 2 + Math.sin(turn) * out];
      const spin = roll() * 6.28;
      for (let k = 0; k < blades; k++)
        leaf(
          pen,
          x,
          y,
          spin + (k * 6.28) / blades + roll() * 0.6,
          long * (0.75 + roll() * 0.4),
          long * wide,
          [0.42, 0.76, 1.06][coat] * (0.86 + roll() * 0.28),
        );
    }
}
/** Leaflets on both sides of a rib that runs up the tile. */
function comb(pen: Pen, pairs: number, wide: number, tip: (t: number) => number, roll: () => number) {
  for (let i = 0; i < pairs; i++) {
    const t = (i + 0.5) / pairs;
    for (const side of [-1, 1]) {
      const long = tip(t) * SIZE * (0.88 + roll() * 0.16);
      const turn = -Math.PI / 2 + side * (1.25 - 0.55 * t + roll() * 0.12);
      leaf(pen, SIZE / 2, SIZE * (0.97 - 0.84 * t), turn, long, wide, 0.68 + roll() * 0.3);
    }
  }
  pen.fillStyle = "#d6d2b4";
  pen.fillRect(SIZE / 2 - 1.5, SIZE * 0.06, 3, SIZE * 0.92);
}

/** Half as large. What is seen through is made up for, so that a tree does not lose its leaves with distance. */
function shrink(from: Uint8Array, size: number, solid: number[]) {
  const [w, h] = [(size * TILES) / 2, size / 2];
  const to = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sum = [0, 0, 0, 0];
      for (const [i, j] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ]) {
        const k = ((y * 2 + j) * w * 2 + x * 2 + i) * 4;
        for (let c = 0; c < 4; c++) sum[c] += from[k + c];
      }
      to.set(
        sum.map((v) => v / 4),
        (y * w + x) * 4,
      );
    }
  for (let tile = 1; tile < TILES; tile++) {
    const found: number[] = [];
    const each = (run: (at: number) => void) => {
      for (let y = 0; y < h; y++) for (let x = tile * h; x < (tile + 1) * h; x++) run((y * w + x) * 4 + 3);
    };
    each((at) => found.push(to[at]));
    found.sort((a, b) => b - a);
    const edge = found[Math.min(Math.round(solid[tile] * found.length), found.length - 1)];
    const gain = edge > 0 ? Math.min((CUT * 255) / edge, 3) : 1;
    each((at) => (to[at] = Math.min(to[at] * gain, 255)));
  }
  return to;
}

let made: THREE.DataTexture | null = null;
/** Drawn once, for all plants. */
export function leafPicture() {
  if (made) return made;
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [SIZE * TILES, SIZE];
  const pen = canvas.getContext("2d", { willReadFrequently: true }) as Pen;
  const roll = dice(97);
  const on = (tile: number, draw: () => void) => {
    pen.save();
    pen.translate(tile * SIZE, 0);
    pen.beginPath();
    pen.rect(0, 0, SIZE, SIZE);
    pen.clip();
    draw();
    pen.restore();
  };
  on(TILE.solid, () => {
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, SIZE, SIZE);
  });
  on(TILE.broad, () => tuft(pen, 17, 5, 15, 0.2, roll));
  on(TILE.small, () => tuft(pen, 34, 4, 9.5, 0.34, roll));
  on(TILE.frond, () => comb(pen, 21, 3.6, (t) => 0.47 * Math.sin(Math.PI * (0.16 + 0.76 * t)) ** 0.7, roll));
  on(TILE.needle, () => comb(pen, 25, 3.4, (t) => 0.46 * (1 - t) ** 0.8 + 0.06, roll));
  const first = new Uint8Array(pen.getImageData(0, 0, canvas.width, SIZE).data);
  // Between the leaves the colour goes on, or their edges would darken.
  const solid = Array.from({ length: TILES }, () => 0);
  for (let i = 0; i < first.length; i += 4) {
    if (first[i + 3] >= CUT * 255) solid[Math.floor(((i / 4) % canvas.width) / SIZE)] += 1 / (SIZE * SIZE);
    if (first[i + 3] < 8) first.fill(170, i, i + 3);
  }
  const mipmaps = [{ data: first, width: canvas.width, height: SIZE }];
  // Tiles would run into each other if they became any smaller.
  for (let size = SIZE; size > 4; size /= 2) {
    const data = shrink(mipmaps[mipmaps.length - 1].data, size, solid);
    mipmaps.push({ data, width: (size * TILES) / 2, height: size / 2 });
  }
  made = new THREE.DataTexture(first, canvas.width, SIZE);
  made.mipmaps = mipmaps;
  made.minFilter = THREE.LinearMipmapLinearFilter;
  made.magFilter = THREE.LinearFilter;
  made.anisotropy = 2;
  made.needsUpdate = true;
  return made;
}
