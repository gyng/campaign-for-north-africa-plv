// Names on the map, as HTML so they stay sharp. The map moves them every frame.
import { worry } from "../ui/worry.ts";
import type { Counters } from "./counters.ts";
import { isThin } from "../data/stock.ts";
import { days, fullName, shortName, tons } from "../data/words.ts";
import type { Desk } from "../ui/desk.ts";
import type { Army } from "./army.ts";
import { type Flights, JOBS } from "./flights.ts";
import type { Town } from "../sim/session.ts";
import type { Camera } from "./camera.ts";
import type { Ground } from "./ground.ts";

type Tag = { el: HTMLElement; html: string; kind: string; used: boolean };
const HUD = "#left, #when, #news .news, #tools, .card, #strip, #mini, .menu";

/** Further off than this only trouble is written on the map. */
const FAR = 62;
/** Steps between a lost and a won fight, over the whole bar. */
const LEAN = 24;
/** The red burst that marks a battle on a map, with crossed swords. */
const BURST = `<svg class="burst" viewBox="0 0 40 40" aria-hidden="true"><path class="star" d="${star(11, 19.5, 13.5)}"/><path class="swords" d="M12 11.5L26 26M28 11.5L14 26M23.5 28.5l5-5M16.5 28.5l-5-5M26.5 26.5l2.5 2.5M13.5 26.5L11 29"/></svg>`;
/** What a unit is doing, as a small sign. */
const sign = (d: string) => `<svg class="does" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`;
const DOES: Record<string, string> = {
  retreat: sign("M13 13V9.5a4 4 0 00-4-4H3M6.5 2L3 5.5 6.5 9"),
  moving: sign("M3 3l5 5-5 5M8.5 3l5 5-5 5"),
  attacking: sign("M3 2.5l10 10M13 2.5l-10 10M9.5 13.5l4-4M6.5 13.5l-4-4"),
  defending: sign("M8 2l5 2v4c0 3-2 5-5 6.2C5 13 3 11 3 8V4z"),
  dug: sign("M1.5 12h13M3.5 12c0-6 9-6 9 0"),
  waiting: sign("M8 2.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11M8 5v3.2l2.2 1.5"),
};
const PLANE = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M7 1h2l.6 5L15 8v2l-5.6-.8L9 13l2 1.2V15H5v-.8L7 13l-.4-3.8L1 10V8l5.4-2z"/></svg>`;
const WHITE = `<svg viewBox="0 0 30 34" aria-hidden="true"><path class="pole" d="M5 2v31"/><path class="cloth" d="M6 3c5-3 9 3 14 1 3-1 5-1 7 0l-1 13c-3-1-5 1-8 1-4 0-7-3-12-1z"/></svg>`;
const CROSS = `<svg viewBox="0 0 30 34" aria-hidden="true"><path class="pole" d="M15 6v27M7 14h16"/></svg>`;
const STOCK = [
  ["fuel", "needFuel"],
  ["ammo", "needAmmo"],
  ["stores", "needStores"],
] as const;
const CARRIED = ["fuel", "ammo", "water"] as const;

/** The outline of a star, around the middle of a box of 40. */
function star(points: number, out: number, inner: number) {
  const spots = Array.from({ length: points * 2 }, (_, i) => {
    const [a, r] = [(i / points) * Math.PI, i % 2 ? inner : out - (i % 4 ? 2.5 : 0)];
    return `${(20 + Math.sin(a) * r).toFixed(1)} ${(20 - Math.cos(a) * r).toFixed(1)}`;
  });
  return `M${spots.join("L")}Z`;
}

export class Labels {
  private root: HTMLElement;
  private tags = new Map<string, Tag>();
  /** Where the panels are, so names do not show through them. */
  private panels: DOMRect[] = [];
  private looked = 0;
  private desk: Desk;
  private camera: Camera;
  private ground: Ground;
  private army: Army;
  private counters: Counters;
  private flights: Flights;

  constructor(
    root: HTMLElement,
    desk: Desk,
    camera: Camera,
    ground: Ground,
    army: Army,
    counters: Counters,
    flights: Flights,
  ) {
    this.root = root;
    this.flights = flights;
    [this.desk, this.camera, this.ground, this.army, this.counters] = [desk, camera, ground, army, counters];
  }

  private put(key: string, kind: string, html: string, x: number, z: number, lift: number, down = 0) {
    let tag = this.tags.get(key);
    if (!tag) {
      const el = document.createElement("div");
      const [what, id] = key.split(":");
      if (what === "dump" || what === "town" || what === "fight" || what === "flight") el.dataset[what] = id;
      this.root.append(el);
      this.tags.set(key, (tag = { el, html: "", kind: "", used: true }));
    }
    tag.used = true;
    if (tag.html !== html) {
      tag.el.innerHTML = tag.html = html;
    }
    if (tag.kind !== kind) tag.el.className = tag.kind = kind;
    const [px, py, front] = this.camera.screen(x, this.ground.height(x, z) + lift, z);
    const on = front && px > -90 && py > -40 && px < innerWidth + 90 && py < innerHeight + 60;
    tag.el.style.visibility = on ? "visible" : "hidden";
    tag.el.style.transform = `translate(${px.toFixed(1)}px, ${(py + down).toFixed(1)}px) translate(-50%, -100%)`;
    const [tx, ty] = [px, py + down];
    const under = this.panels.some(
      (r) => tx > r.left - 34 && tx < r.right + 34 && ty > r.top - 2 && ty < r.bottom + 26,
    );
    tag.el.classList.toggle("under", under);
  }

  update() {
    const { desk, camera } = this;
    const { session } = desk;
    const { catalog } = session;
    const far = camera.distance;
    if (performance.now() - this.looked > 250) {
      this.looked = performance.now();
      this.panels = [...document.querySelectorAll(HUD)].map((el) => el.getBoundingClientRect());
    }
    for (const t of this.tags.values()) t.used = false;

    session.towns.forEach((t, i) => {
      const kind = catalog.towns[i];
      if (kind.size < 1 && far > 55) return;
      if (kind.size < 2 && far > 78) return;
      const port =
        kind.port > 0 && far < 60
          ? `<i>${"▪".repeat(Math.ceil(t.level))}${"▫".repeat(Math.max(0, kind.levels - Math.ceil(t.level)))}</i>`
          : "";
      const due = far < 60 ? this.due(t) : "";
      // More lines hang down from the name, never up over a counter.
      const below = 16 + (port ? 10 : 0) + (due ? 15 : 0);
      this.put(
        `town:${i}`,
        `town s${kind.size} ${t.side ? "cw" : "ax"}`,
        `${kind.name}${port}${due}`,
        t.x,
        this.clear(t.x, t.z + 0.55),
        0,
        below,
      );
    });

    if (desk.menu) {
      this.sweep();
      return;
    }
    this.clashes(far);
    if (far < FAR && desk.settings.info) this.aloft();
    if (desk.settings.info) this.info(far);
    // Without counters, the models need a name.
    if (desk.settings.pieces === "models")
      for (const [id, at] of this.army.units) {
        const u = session.units.get(id);
        if (!u) continue;
        const { nation } = catalog.units[u.row];
        this.put(`name:${id}`, `name ${nation}`, shortName(session, u), at.x, at.z, 0.3 + far * 0.012);
      }
    this.dumps(far);
    this.graves();
    this.sweep();
  }
  /** What lies in each dump. Small, unless supply is what you are looking at. From far off only the empty ones show. */
  private dumps(far: number) {
    const { desk } = this;
    const { session, settings } = desk;
    const lifeline = new Set(desk.units.filter((u) => u.fuel >= 0).flatMap((u) => session.route(u)));
    for (const d of session.dumps.values()) {
      if (d.side !== session.side && !session.watching) continue;
      const large = desk.supply || desk.dump === d.id || lifeline.has(d);
      const thin = isThin(d);
      if (!large && (!settings.info || (far > FAR && !thin))) continue;
      const goods = STOCK.map(([k, need]) => {
        const full = Math.min(d[k] / Math.max(d[need] * 3, 250), 1);
        return `<b class="${k}" title="${tons(d[k])}" style="--v:${(full * 100) | 0}%"></b>`;
      }).join("");
      const kind = `dump${large ? "" : " small"}${thin ? " thin" : ""}${desk.dump === d.id ? " picked" : ""}${d.priority === 0 ? " off" : ""}`;
      const first = d.priority === 2 ? "<em>1st</em>" : "";
      // Under the name of a town, and what is written with it.
      const below = d.town >= 0 ? (large ? 102 : 92) : large ? 38 : 28;
      this.put(`dump:${d.id}`, kind, `${goods}${first}`, d.x, large ? d.z : this.clear(d.x, d.z), 0, below);
    }
  }
  /** Where units gave up or were wiped out. */
  private graves() {
    const { session } = this.desk;
    for (const l of session.graves) {
      const gaveUp = l.how === "surrendered";
      const html = `${gaveUp ? WHITE : CROSS}<span>${fullName(session, l.id)} ${gaveUp ? "surrendered" : "destroyed"}</span>`;
      this.put(`grave:${l.id}`, "grave", html, l.x, l.z, 0, 0);
    }
  }
  /** What the next ships bring to a port. Nobody tells us about theirs. */
  private due(t: Town) {
    const { session } = this.desk;
    if (t.side !== 0 || t.ships < 0.02 || session.side === 1 || this.desk.menu) return "";
    return `<em>${tons(session.hud.atSea * t.ships)} due in ${days(session.hud.toShips)}</em>`;
  }
  /** Each flight says what it is for. */
  private aloft() {
    const { session } = this.desk;
    const { missions } = session.catalog;
    this.flights.aloft.forEach((f, i) => {
      if (!session.sight[this.flights.hex(f)] && !f.own) return;
      const name = missions[JOBS.indexOf(f.job)];
      const html = `${PLANE}${f.own ? name : "Enemy aircraft"}`;
      this.put(`flight:${i}`, `flight${f.own ? "" : " foe"}`, html, f.x, f.z, f.high, -16);
    });
  }
  /** Over each fight: who is in it, which way it leans, and what it has cost so far. A click opens its card. */
  private clashes(far: number) {
    const { session } = this.desk;
    const shown: { hex: number; from: number[] }[] = [];
    for (const b of session.battles) {
      if (!session.sight[b.hex]) continue;
      const from = session.attackers(b).filter((u) => u.side === b.side);
      const to = [...session.units.values()].filter((u) => u.side !== b.side && u.hex === b.hex);
      const [first, foe] = [from[0], to[0]];
      if (!first || !foe) continue;
      // Two that attack each other are in one fight, not two.
      if (shown.some((s) => from.some((u) => u.hex === s.hex) && s.from.includes(b.hex))) continue;
      shown.push({ hex: b.hex, from: from.map((u) => u.hex) });
      const lean = Math.round(Math.min(Math.max(0.5 + b.edge / LEAN, 0.06), 0.94) * 20) * 5;
      const html = `${BURST}<i class="${b.side ? "cw" : "ax"}" style="--v:${lean}%"></i>`;
      const [x, z] = [(first.x + b.x) / 2, Math.max(first.z, b.z)];
      this.put(`fight:${b.hex}`, "clash", html, x, this.clear(x, z + Math.max(0.5, far * 0.016)), 0, 46);
    }
  }
  /** Above each unit: what it does. For yours also trouble in words, or else cohesion and what it carries. */
  private info(far: number) {
    const { session, settings } = this.desk;
    const { catalog } = session;
    for (const u of session.units.values()) {
      const at = this.army.units.get(u.id);
      if (!at) continue;
      const own = session.watching || u.side === session.side;
      const state = catalog.states[u.state];
      const fights = state === "attacking" || state === "defending";
      // Of the enemy you see what they do, but not how they are.
      const flees = (own || !!u.seen) && !!session.fleeing(u);
      const does = flees
        ? DOES.retreat
        : own || u.seen
          ? (DOES[state] ?? (own && u.dug ? DOES.dug : ""))
          : "";
      const bad = own ? worry(u, catalog.states, catalog.brokenAt) : null;
      if (far > FAR && !bad?.alarm && !fights && !flees) continue;
      if (!own && !does) continue;
      const goods = CARRIED.map((k) => `<b class="${k}" style="--v:${Math.round(u[k] * 20) * 5}%"></b>`);
      const cohesion = `${u.cohesion > 0 ? "+" : ""}${Math.round(u.cohesion)}`;
      const brief = !own || (far > FAR && !bad?.alarm);
      const html = `${does}${flees ? "Falling back" : brief ? "" : bad?.alarm ? bad.text : `${cohesion}${goods.join("")}`}`;
      const kind = `info ${flees ? "flees" : does ? state : ""}${bad?.alarm ? " bad" : ""}`;
      const p = settings.pieces === "models" ? undefined : this.counters.placed.get(u.id);
      if (p) {
        const { y } = p.mesh.position;
        this.put(`info:${u.id}`, kind, html, p.x, p.z - this.counters.size * 0.52, y, -1);
      } else this.put(`info:${u.id}`, kind, html, at.x, at.z, 0.3 + far * 0.012, -20);
    }
  }
  /** The nearest place further down the map where no counter covers a name. */
  private clear(x: number, z: number) {
    const { size, placed, group } = this.counters;
    if (!group.visible) return z;
    let at = z;
    for (let turn = 0; turn < 4; turn++) {
      const over = [...placed.values()].find(
        (p) => p.mesh.visible && Math.abs(p.x - x) < size * 0.95 && Math.abs(p.z - at) < size * 0.62,
      );
      if (!over) break;
      at = over.z + size * 0.64;
    }
    return at;
  }
  private sweep() {
    for (const [key, t] of this.tags) {
      if (t.used) continue;
      t.el.remove();
      this.tags.delete(key);
    }
  }
}
