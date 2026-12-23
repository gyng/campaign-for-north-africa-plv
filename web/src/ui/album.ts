// The photographs of a war: the player's own, and those that the newspaper's photographer takes of what happens.
// They last as long as the page is open.

import type { View } from "../render/photo.ts";

export const FILMS = {
  colour: { name: "Colour", css: "none", old: false },
  grey: { name: "Black and white", css: "grayscale(1) contrast(1.18) brightness(1.04)", old: true },
  old: { name: "Old print", css: "grayscale(1) sepia(0.5) contrast(1.12) brightness(1.06)", old: true },
} as const;
export type Film = keyof typeof FILMS;

export type Print = {
  id: number;
  url: string;
  stage: number;
  part: number;
  x: number;
  z: number;
  /** The town nearest to it. */
  where: string;
  /** From where the press took it, and whom it shows: the English name of a unit. */
  view?: View;
  who?: string;
  /** The player took it. */
  own: boolean;
  /** How much there is to see in it, from `detail`. */
  detail: number;
};
type Facts = Omit<Print, "id" | "url">;
/** How many of each kind are kept. */
const [OWN, PRESS] = [40, 30];

/** What the film and the lens do to a picture: tones, grain, and corners that are a little darker. */
export function develop(picture: HTMLCanvasElement, film: Film) {
  const { css, old } = FILMS[film];
  const { width, height } = picture;
  const out = document.createElement("canvas");
  [out.width, out.height] = [width, height];
  const pen = out.getContext("2d") as CanvasRenderingContext2D;
  pen.filter = css;
  pen.drawImage(picture, 0, 0);
  pen.filter = "none";
  if (!old) return out;
  const grain = document.createElement("canvas");
  [grain.width, grain.height] = [256, 256];
  const speck = grain.getContext("2d") as CanvasRenderingContext2D;
  const dots = speck.createImageData(256, 256);
  for (let i = 0; i < dots.data.length; i += 4) {
    dots.data[i] = dots.data[i + 1] = dots.data[i + 2] = Math.random() * 255;
    dots.data[i + 3] = 30;
  }
  speck.putImageData(dots, 0, 0);
  pen.globalCompositeOperation = "overlay";
  pen.fillStyle = pen.createPattern(grain, "repeat") as CanvasPattern;
  pen.fillRect(0, 0, width, height);
  pen.globalCompositeOperation = "multiply";
  const far = Math.hypot(width, height) / 2;
  const dark = pen.createRadialGradient(width / 2, height / 2, far * 0.55, width / 2, height / 2, far);
  dark.addColorStop(0, "#fff");
  dark.addColorStop(1, "#8d867a");
  pen.fillStyle = dark;
  pen.fillRect(0, 0, width, height);
  return out;
}

/** A picture with less in it than this is dull. */
export const DULL = 8;
/** How much there is to see in a picture. Dust and an empty sky give little: about 3, where a busy scene has 10. */
export function detail(picture: HTMLCanvasElement) {
  const [w, h] = [96, 56];
  const small = document.createElement("canvas");
  [small.width, small.height] = [w, h];
  const pen = small.getContext("2d", { willReadFrequently: true }) as CanvasRenderingContext2D;
  pen.drawImage(picture, 0, 0, w, h);
  const { data } = pen.getImageData(0, 0, w, h);
  let sum = 0;
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const i = (y * w + x) * 4 + 1;
      sum += Math.abs(data[i] - data[i + 4]) + Math.abs(data[i] - data[i + w * 4]);
    }
  return sum / (w * h);
}

export class Album {
  prints: Print[] = [];
  private ids = 0;
  private war = 0;

  /** Keeps a picture. The oldest of its kind goes when there are too many. */
  async add(picture: HTMLCanvasElement, facts: Facts) {
    const { war } = this;
    const type = facts.own ? "image/png" : "image/jpeg";
    const blob = await new Promise<Blob | null>((done) => picture.toBlob(done, type, 0.85));
    // Another war may have begun meanwhile.
    if (!blob || war !== this.war) return null;
    const print = { ...facts, id: ++this.ids, url: URL.createObjectURL(blob) };
    this.prints.push(print);
    const same = this.prints.filter((p) => p.own === facts.own);
    if (same.length > (facts.own ? OWN : PRESS)) this.drop(same[0]);
    return print;
  }
  private drop(print: Print) {
    URL.revokeObjectURL(print.url);
    this.prints = this.prints.filter((p) => p !== print);
  }
  clear() {
    this.war++;
    for (const p of this.prints) this.drop(p);
  }
}
