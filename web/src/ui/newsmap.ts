// The map of the front as a newspaper draws it: lines only, the sea ruled, and the enemy's ground hatched.
import { nearest } from "../data/words.ts";
import type { Session } from "../sim/session.ts";

/** Hexes across. Pixels across, twice what the page shows. */
const [SPAN, WIDE] = [30, 900];
const INK = "#1c1813";

export function newsmap(
  canvas: HTMLCanvasElement,
  session: Session,
  at: { x: number; z: number },
  tall: number,
  /** What the paper calls a town. */
  called: (name: string) => string,
) {
  const high = Math.round(WIDE * tall);
  [canvas.width, canvas.height] = [WIDE, high];
  const pen = canvas.getContext("2d");
  if (!pen) return;
  const { territory, catalog } = session;
  const { grid, terrain } = territory;
  territory.look();
  const k = WIDE / SPAN;
  // It stays on the map.
  const fit = (v: number, half: number, all: number) =>
    all < half * 2 ? all / 2 : Math.min(Math.max(v, half), all - half);
  const left = fit(at.x, SPAN / 2, catalog.cols) - SPAN / 2;
  const top = fit(at.z, high / k / 2, catalog.rows * catalog.row) - high / k / 2;
  const enemy = 1 - Math.min(session.side, 1);
  const image = pen.createImageData(WIDE, high);
  const land = new Uint8Array(WIDE * high);
  for (let y = 0; y < high; y++)
    for (let x = 0; x < WIDE; x++) {
      // A little noise keeps the shore from looking like hexes.
      const shake = Math.sin(x * 0.07 + Math.sin(y * 0.05) * 2) * 0.16 + Math.sin(y * 0.09 + x * 0.02) * 0.16;
      const hex = grid.at(left + x / k + shake, top + y / k + shake * 0.7);
      const i = y * WIDE + x;
      land[i] = hex < 0 || terrain[hex] ? 1 : 0;
      const hatch = hex >= 0 && land[i] && territory.side[hex] === enemy && (x + y) % 15 < 3;
      const shore = i >= WIDE && x > 0 && (land[i] !== land[i - 1] || land[i] !== land[i - WIDE]);
      const ruled = !land[i] && y % 9 < 1.5;
      if (hatch || ruled || shore) image.data.set([28, 24, 19, shore ? 255 : hatch ? 150 : 120], i * 4);
      // The line is a few dots thick.
      if (shore) for (const n of [i - 1, i - WIDE, i - WIDE - 1]) image.data.set([28, 24, 19, 255], n * 4);
    }
  pen.putImageData(image, 0, 0);
  pen.strokeStyle = INK;
  pen.lineCap = "round";
  const line = (layer: "road" | "rail", wide: number, dash: number[]) => {
    const ways = session.core.layer(layer);
    pen.lineWidth = wide;
    pen.setLineDash(dash);
    pen.beginPath();
    for (let h = 0; h < ways.length; h++) {
      if (!ways[h]) continue;
      const [x, z] = grid.centre(h);
      if (x < left - 1 || x > left + SPAN + 1 || z < top - 1 || z > top + high / k + 1) continue;
      const odd = Math.floor(h / catalog.cols) & 1;
      // Each pair of neighbours once: to the right, and the two below.
      for (const n of [h + 1, h + catalog.cols + odd, h + catalog.cols + odd - 1]) {
        if (!ways[n]) continue;
        const [a, b] = grid.centre(n);
        if (Math.hypot(a - x, b - z) > 1.2) continue;
        pen.moveTo((x - left) * k, (z - top) * k);
        pen.lineTo((a - left) * k, (b - top) * k);
      }
    }
    pen.stroke();
  };
  line("road", 4, []);
  line("rail", 7, [3, 9]);
  pen.setLineDash([]);
  pen.font = '600 25px "Jost Variable", Jost, "Yu Mincho", "Songti TC", "MingLiU", sans-serif';
  const main = nearest(session, at).name;
  catalog.towns.forEach((t, i) => {
    const { x, z } = session.towns[i];
    const [px, py] = [(x - left) * k, (z - top) * k];
    if (px < 20 || px > WIDE - 20 || py < 20 || py > high - 20) return;
    pen.beginPath();
    pen.arc(px, py, t.name === main ? 11 : 7, 0, 7);
    pen.fillStyle = INK;
    pen.fill();
    const own = called(t.name);
    const name = t.name === main ? own.toUpperCase() : own;
    const wide = pen.measureText(name).width;
    const off = t.name === main ? 54 : 16;
    const tx = px + off + wide > WIDE - 8 ? px - off - wide : px + off;
    pen.lineWidth = 9;
    pen.strokeStyle = "#e0d5b8";
    pen.strokeText(name, tx, py - 8);
    pen.fillText(name, tx, py - 8);
  });
  // An arrow to the news.
  const [ax, ay] = [(at.x - left) * k, (at.z - top) * k];
  pen.beginPath();
  pen.arc(ax, ay, 46, 0, 7);
  pen.lineWidth = 6;
  pen.strokeStyle = INK;
  pen.stroke();
}
