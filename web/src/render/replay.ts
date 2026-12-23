// The counters of a war that is looked at again. They are drawn flat over the map, where the camera sees their hexes.
import { SIDE } from "../data/look.ts";
import { echelon, shortName } from "../data/words.ts";
import type { Extra } from "../sim/film.ts";
import { Grid } from "../sim/hex.ts";
import type { Desk } from "../ui/desk.ts";
import { symbolOf } from "../ui/faces.ts";
import type { Reel } from "../ui/reel.ts";
import type { Camera } from "./camera.ts";
import { type Face, PIXELS, draw } from "./face.ts";
import type { Ground } from "./ground.ts";

/** Pixels of a kept picture, and a counter on the screen: least and most. */
const [KEPT, SMALL, LARGE] = [112, 25, 54];
/** Stages that a trail goes back, in this many steps. */
const [BACK, STEPS] = [2.2, 5];
/** Towns of this size have their name written. */
const NAMED = 3;

export class Replay {
  private canvas = document.createElement("canvas");
  private pen = Object.assign(document.createElement("canvas"), { width: PIXELS, height: PIXELS });
  private faces = new Map<string, HTMLCanvasElement>();
  private desk: Desk;
  private camera: Camera;
  private ground: Ground;
  private grid: Grid;

  constructor(after: HTMLElement, desk: Desk, camera: Camera, ground: Ground) {
    [this.desk, this.camera, this.ground] = [desk, camera, ground];
    this.grid = new Grid(desk.session.catalog);
    this.canvas.id = "replay";
    after.after(this.canvas);
  }
  hide() {
    this.canvas.style.display = "none";
  }
  private face(u: Extra) {
    const { session, settings } = this.desk;
    const kind = session.catalog.units[u.row];
    // In quarters, or there would be a picture for every percent.
    const strength = Math.min(Math.ceil(u.share * 4) / 4, 1);
    const key = `${u.row},${u.group},${strength},${settings.signs}`;
    let got = this.faces.get(key);
    if (got) return got;
    const pen = this.pen.getContext("2d") as CanvasRenderingContext2D;
    draw(pen, {
      nation: kind.nation as Face["nation"],
      signs: settings.signs,
      symbol: symbolOf(u),
      size: echelon(kind.name, u.group),
      name: shortName(session, u),
      strength,
      hurt: [0.75, 0.5, 0.25].filter((s) => strength <= s).length,
      mark: "",
      alarm: false,
      star: false,
      led: false,
      old: false,
      picked: false,
    });
    got = Object.assign(document.createElement("canvas"), { width: KEPT, height: KEPT });
    const g = got.getContext("2d") as CanvasRenderingContext2D;
    g.imageSmoothingQuality = "high";
    g.drawImage(this.pen, 0, 0, KEPT, KEPT);
    this.faces.set(key, got);
    return got;
  }
  private spot(x: number, z: number) {
    return this.camera.screen(x, this.ground.height(x, z), z);
  }

  update({ film, time }: Reel) {
    const { canvas, camera, desk } = this;
    const dense = Math.min(devicePixelRatio, 2);
    const [w, h] = [Math.round(innerWidth * dense), Math.round(innerHeight * dense)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
    canvas.style.display = "";
    const g = canvas.getContext("2d") as CanvasRenderingContext2D;
    g.setTransform(dense, 0, 0, dense, 0, 0);
    g.clearRect(0, 0, innerWidth, innerHeight);
    const { units, fights, owner } = film.at(time);
    const { towns } = desk.session.catalog;

    // Where each has come from.
    const past = Array.from({ length: STEPS }, (_, i) => {
      const then = film.at(Math.max(time - (BACK * (STEPS - i)) / STEPS, film.start));
      return new Map(then.units.map((u) => [u.id, u]));
    });
    g.lineCap = g.lineJoin = "round";
    for (const u of units) {
      const way = [...past.flatMap((p) => p.get(u.id) ?? []), u];
      const moved = way.some((p) => Math.hypot(p.x - u.x, p.z - u.z) > 0.6);
      if (!moved) continue;
      for (let i = 1; i < way.length; i++) {
        const [a, b] = [way[i - 1], way[i]];
        if (Math.hypot(a.x - b.x, a.z - b.z) > 12) continue;
        const [ax, ay] = this.spot(a.x, a.z);
        const [bx, by] = this.spot(b.x, b.z);
        g.strokeStyle = SIDE[u.side];
        g.globalAlpha = (0.75 * i) / way.length;
        g.lineWidth = 2 + (4 * i) / way.length;
        g.beginPath();
        g.moveTo(ax, ay);
        g.lineTo(bx, by);
        g.stroke();
      }
    }
    g.globalAlpha = 1;

    g.textAlign = "center";
    towns.forEach((t, i) => {
      if (t.size < 2) return;
      const [x, z] = this.grid.centre(t.hex);
      const [px, py, front] = this.spot(x, z);
      if (!front) return;
      g.fillStyle = SIDE[owner[i]] ?? "#cfc4a8";
      g.strokeStyle = "#1d1a14";
      g.lineWidth = 1.5;
      const r = t.size >= NAMED ? 4.5 : 3;
      g.beginPath();
      g.arc(px, py, r, 0, 7);
      g.fill();
      g.stroke();
      if (t.size < NAMED) return;
      g.font = `${t.size > 3 ? 15 : 13}px "Libre Caslon Text", serif`;
      g.lineWidth = 3.5;
      g.strokeStyle = "#f3ead2d0";
      g.fillStyle = "#1d1916";
      g.strokeText(t.name, px, py + 19);
      g.fillText(t.name, px, py + 19);
    });

    // As big as a hex and a half, within reason. Those in one place lie on each other like cards.
    const [ax] = this.spot(camera.target.x, camera.target.z);
    const [bx] = this.spot(camera.target.x + 1, camera.target.z);
    const size = Math.min(Math.max((bx - ax) * 2.2, SMALL), LARGE);
    const piles = new Map<string, number>();
    for (const u of units.toSorted((a, b) => a.z - b.z)) {
      const [px, py, front] = this.spot(u.x, u.z);
      if (!front) continue;
      const pile = `${Math.round(px / size)},${Math.round(py / size)}`;
      const n = piles.get(pile) ?? 0;
      piles.set(pile, n + 1);
      const [x, y] = [px - size / 2 + n * 5, py - size / 2 - n * 5];
      g.fillStyle = "#0006";
      g.beginPath();
      g.roundRect(x + 2, y + 3, size, size, size * 0.1);
      g.fill();
      g.save();
      g.beginPath();
      g.roundRect(x, y, size, size, size * 0.1);
      g.clip();
      g.drawImage(this.face(u), x, y, size, size);
      g.restore();
    }
    for (const hex of fights) {
      const [px, py, front] = this.spot(...this.grid.centre(hex));
      if (front) this.burst(g, px, py - size * 0.62, size * 0.36);
    }
  }
  /** The red star of a fight, as on the map during the war. */
  private burst(g: CanvasRenderingContext2D, x: number, y: number, r: number) {
    g.beginPath();
    for (let i = 0; i < 22; i++) {
      const far = i % 2 ? r * 0.68 : r;
      const a = (i / 22) * Math.PI * 2;
      g.lineTo(x + Math.sin(a) * far, y - Math.cos(a) * far);
    }
    g.closePath();
    g.fillStyle = "#d3240f";
    g.strokeStyle = "#fff4dc";
    g.lineWidth = 1.5;
    g.fill();
    g.stroke();
  }
}
