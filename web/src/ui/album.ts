// The photographs of a war: the player's own, and those that the newspaper's photographer takes of what happens.
// `prints.ts` keeps them for the next visit.

import { perIssue } from "../data/paper.ts";
import type { View } from "../render/photo.ts";
import { dropPrint, keepPrint, printsOf } from "./prints.ts";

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
  /** Its place in the store, or 0. */
  key: number;
};
export type Facts = Omit<Print, "id" | "url" | "key">;
/** How many of each kind are kept, and how many of the press's for one issue. */
const [OWN, PRESS, ISSUE] = [40, 600, 12];
/** Pictures from less than this many hexes apart are of the same place. */
const SAME = 3;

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
  /** The name of the war in the store. Without one, as behind the menu, nothing is kept. */
  private war = "";
  /** The pictures that the war already had are here. */
  ready = true;
  /** Goes up with each war, also with the same one again. */
  private wars = 0;

  /** Keeps a picture. The oldest of its kind goes when there are too many. */
  async add(picture: HTMLCanvasElement, facts: Facts) {
    const { war, wars } = this;
    const file = (type: string, quality?: number) =>
      new Promise<Blob | null>((done) => picture.toBlob(done, type, quality));
    const blob = await (facts.own ? file("image/png") : file("image/jpeg", 0.85));
    // Another war may have begun meanwhile.
    if (!blob || wars !== this.wars) return null;
    const print = this.put(facts, blob);
    // The player's own are large, and take less room in the store than on the screen.
    if (war) {
      const small = facts.own ? await file("image/jpeg", 0.92) : blob;
      const key = small ? await keepPrint(war, facts, small) : 0;
      if (this.prints.includes(print)) print.key = key;
      else if (key && wars === this.wars) void dropPrint(key);
    }
    return print;
  }
  private put(facts: Facts, blob: Blob, key = 0) {
    const print: Print = { ...facts, id: ++this.ids, url: URL.createObjectURL(blob), key };
    this.prints.push(print);
    const same = this.prints.filter((p) => p.own === facts.own);
    const week = Math.floor(facts.stage / perIssue());
    const issue = facts.own ? [] : same.filter((p) => Math.floor(p.stage / perIssue()) === week);
    if (issue.length > ISSUE) {
      // Of places with more than one, the picture that shows least.
      const old = issue.filter((p) => p !== print);
      const near = (p: Print) => issue.some((o) => o !== p && Math.hypot(o.x - p.x, o.z - p.z) < SAME);
      const twice = old.filter(near);
      this.drop((twice.length ? twice : old).reduce((a, b) => (b.detail < a.detail ? b : a)));
    }
    if (same.length > (facts.own ? OWN : PRESS)) this.drop(same[0]);
    return print;
  }
  private drop(print: Print) {
    URL.revokeObjectURL(print.url);
    this.prints = this.prints.filter((p) => p !== print);
    if (print.key) void dropPrint(print.key);
  }
  clear() {
    this.wars++;
    this.war = "";
    this.ready = true;
    for (const p of this.prints) URL.revokeObjectURL(p.url);
    this.prints = [];
  }
  /** Goes on with the pictures that a war already has, up to where it is now. */
  async open(war: string, stage: number, part: number) {
    const { wars } = this;
    this.war = war;
    this.ready = false;
    const kept = await printsOf(war);
    if (wars !== this.wars) return;
    this.ready = true;
    const fresh = this.prints;
    this.prints = [];
    for (const { key, facts, blob } of kept) {
      if (fresh.some((p) => p.key === key)) continue;
      // Taken after the last save, so it has not happened yet.
      if (facts.stage > stage || (facts.stage === stage && facts.part > part)) void dropPrint(key);
      else this.put(facts, blob, key);
    }
    this.prints.push(...fresh);
  }
}
