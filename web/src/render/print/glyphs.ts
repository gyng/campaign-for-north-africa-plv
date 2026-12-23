// The letters of the map in one picture. It holds distances to their edges, so they stay sharp at any size
// and can have a halo.
import * as THREE from "three";

/** Upright for land, sloped for water. */
export const FACES = {
  roman: `400 {} "Libre Caslon Text"`,
  italic: `italic 400 {} "Libre Caslon Text"`,
} as const;
export type Face = keyof typeof FACES;

/** Pixels in an em, around each letter, and across the picture. */
const [EM, PAD, WIDE] = [60, 10, 2048];

export type Glyph = {
  /** In the picture, 0 to 1: left, top, right, bottom. */
  uv: [number, number, number, number];
  /** From the pen to the left and to the top of the box, and its size, in ems. */
  left: number;
  top: number;
  wide: number;
  tall: number;
  /** How far the pen moves on. */
  step: number;
};
/** Signs that no face has: a town, and a well. */
export const [TOWN, WELL] = ["\u25a0", "\u25cb"];

export class Glyphs {
  readonly picture: THREE.DataTexture;
  private all = new Map<string, Glyph>();
  /** How high a capital is, in ems. */
  readonly cap: Record<Face, number>;

  private constructor(wanted: Map<Face, Set<string>>) {
    const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!pen) throw new Error("no canvas for the letters");
    pen.canvas.width = pen.canvas.height = EM * 3;
    const boxes: { data: Uint8Array; w: number; h: number; glyph: Glyph }[] = [];
    this.cap = { roman: 0.7, italic: 0.7 };
    for (const [face, letters] of wanted) {
      pen.font = FACES[face].replace("{}", `${EM}px`);
      pen.textBaseline = "alphabetic";
      this.cap[face] = pen.measureText("H").actualBoundingBoxAscent / EM;
      for (const letter of letters) {
        const sign = letter === TOWN || letter === WELL;
        const m = pen.measureText(letter);
        const [l, r] = sign ? [0, EM * 0.6] : [m.actualBoundingBoxLeft, m.actualBoundingBoxRight];
        const [a, d] = sign ? [EM * 0.6, 0] : [m.actualBoundingBoxAscent, m.actualBoundingBoxDescent];
        const [w, h] = [Math.ceil(l + r) + PAD * 2, Math.ceil(a + d) + PAD * 2];
        const [x, y] = [PAD + Math.ceil(l), PAD + Math.ceil(a)];
        pen.clearRect(0, 0, EM * 3, EM * 3);
        if (letter === TOWN) pen.fillRect(x, y - EM * 0.6, EM * 0.6, EM * 0.6);
        else if (letter === WELL) {
          pen.lineWidth = EM * 0.13;
          pen.beginPath();
          pen.arc(x + EM * 0.3, y - EM * 0.3, EM * 0.23, 0, 7);
          pen.stroke();
        } else pen.fillText(letter, x, y);
        const data = distances(pen.getImageData(0, 0, w, h).data, w, h);
        const glyph: Glyph = {
          uv: [0, 0, 0, 0],
          left: -x / EM,
          top: -y / EM,
          wide: w / EM,
          tall: h / EM,
          step: (sign ? EM * 0.6 : m.width) / EM,
        };
        this.all.set(face + letter, glyph);
        boxes.push({ data, w, h, glyph });
      }
    }
    // The tallest first, so that rows are full.
    boxes.sort((a, b) => b.h - a.h);
    let [x, y, row] = [0, 0, 0];
    const at = boxes.map(({ w, h }) => {
      if (x + w > WIDE) [x, y, row] = [0, y + row, 0];
      row = Math.max(row, h);
      x += w;
      return [x - w, y];
    });
    const high = y + row;
    const out = new Uint8Array(WIDE * high);
    boxes.forEach(({ data, w, h, glyph }, i) => {
      const [left, top] = at[i];
      for (let j = 0; j < h; j++) out.set(data.subarray(j * w, (j + 1) * w), (top + j) * WIDE + left);
      glyph.uv = [left / WIDE, top / high, (left + w) / WIDE, (top + h) / high];
    });
    this.picture = new THREE.DataTexture(out, WIDE, high, THREE.RedFormat);
    this.picture.magFilter = THREE.LinearFilter;
    this.picture.minFilter = THREE.LinearMipmapLinearFilter;
    this.picture.generateMipmaps = true;
    this.picture.anisotropy = 8;
    this.picture.unpackAlignment = 1;
    this.picture.needsUpdate = true;
  }
  /** Waits for the faces, then draws every letter that is asked for. */
  static async of(texts: [Face, string][]) {
    const wanted = new Map<Face, Set<string>>();
    for (const [face, text] of texts) {
      const letters = wanted.get(face) ?? new Set<string>();
      wanted.set(face, letters);
      for (const c of text) if (c !== " ") letters.add(c);
    }
    await Promise.all([...wanted.keys()].map((f) => document.fonts.load(FACES[f].replace("{}", "20px"))));
    return new Glyphs(wanted);
  }
  get(face: Face, letter: string) {
    return this.all.get(face + letter);
  }
}

/** For each pixel how deep inside the letter it is: half on the edge, more inside. */
function distances(rgba: Uint8ClampedArray, w: number, h: number) {
  const [out, into] = [new Float64Array(w * h), new Float64Array(w * h)];
  for (let i = 0; i < w * h; i++) {
    const a = rgba[i * 4 + 3] / 255;
    const d = 0.5 - a;
    out[i] = a === 1 ? 0 : a === 0 ? 1e20 : Math.max(0, d) ** 2;
    into[i] = a === 1 ? 1e20 : a === 0 ? 0 : Math.max(0, -d) ** 2;
  }
  for (const f of [out, into]) {
    for (let x = 0; x < w; x++) sweep(f, x, w, h);
    for (let y = 0; y < h; y++) sweep(f, y * w, 1, w);
  }
  return Uint8Array.from(out, (d, i) => {
    const off = Math.sqrt(d) - Math.sqrt(into[i]);
    return Math.min(Math.max(127.5 - (off / PAD) * 127.5, 0), 255);
  });
}
/** Squares of distances along one row, by the lowest of the parabolas over it (Felzenszwalb and Huttenlocher). */
function sweep(f: Float64Array, from: number, by: number, n: number) {
  const line = Array.from({ length: n }, (_, i) => f[from + i * by]);
  const foot = [0];
  const edge = [-Infinity];
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const p = foot[foot.length - 1];
      s = (line[q] - line[p] + q * q - p * p) / (2 * (q - p));
      if (s > edge[edge.length - 1] || foot.length === 1) break;
      foot.pop();
      edge.pop();
    }
    if (foot.length === 1 && s <= edge[0]) [foot[0]] = [q];
    else {
      foot.push(q);
      edge.push(s);
    }
  }
  for (let q = 0, k = 0; q < n; q++) {
    while (k + 1 < foot.length && edge[k + 1] < q) k++;
    f[from + q * by] = (q - foot[k]) ** 2 + line[foot[k]];
  }
}
