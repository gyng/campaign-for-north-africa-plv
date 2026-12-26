// Names on the map, as HTML so they stay sharp. The map moves them every frame.
import { quirksOf } from "../data/quirks.ts";
import { shares } from "../data/look.ts";
import { isWild, wildWhy } from "../data/wild.ts";
import { BLAZE, heat } from "../ui/blaze.ts";
import { housed, rope } from "../ui/pull.ts";
import { LUCK, dieOf, face } from "../ui/dice.ts";
import { type Factor, NAMES, SIGNS, foothold, CHASED, helps, outcome, verdict } from "../ui/verdict.ts";
import { worry } from "../ui/worry.ts";
import type { Counters } from "./counters.ts";
import { isThin } from "../data/stock.ts";
import { labelHtml, nameHtml } from "../data/native.ts";
import { SIDES, WHY, days, percent, shortName, sideName, tons } from "../data/words.ts";
import type { Desk } from "../ui/desk.ts";
import type { Army } from "./army.ts";
import { type Flights, JOBS } from "./flights.ts";
import { Grid } from "../sim/hex.ts";
import type { Battle, Town } from "../sim/session.ts";
import type { Camera } from "./camera.ts";
import type { Ground } from "./ground.ts";

type Tag = {
  el: HTMLElement;
  html: string;
  kind: string;
  used: boolean;
  wide: number;
  high: number;
  /** What the page has of it now, so that only what changed is written. */
  at: string;
  on: boolean;
  under: boolean;
};
/** What the map remembers of a fight, to tell what the last round cost and how it ended. */
type Known = {
  side: number;
  rounds: number;
  hurt: [number, number];
  defenders: number[];
  x: number;
  z: number;
  down: number;
  /** When it was over, and what the last round cost: the attackers, the defenders. */
  ended: number;
  cost: [number, number];
  how: [string, string];
};
/** Milliseconds that the end of a fight stays on the map. */
const ENDED = 4500;
/** Faster than this the rounds come too fast to read. */
const READABLE = 8;
/** On the screen: left, top, right, bottom. */
type Box = [number, number, number, number];
/** Whether a box, with some room round it, lies over one of these. */
const hits = (all: Box[], [l, top, r, b]: Box, room: number) =>
  all.some((o) => l - room < o[2] && r + room > o[0] && top - room < o[3] && b + room > o[1]);
const HUD = "#left, #when, #news .news, #tools, .card, #strip, #mini, .menu";

/** Further off than this small towns have no name. */
const SMALL_TOWNS = 66;
/** Between a town and its name, below it and beside it: pixels at least, and hexes when the houses are near. */
const UNDER = [5, 0.2];
const BESIDE = [13, 0.34];
/** A name goes back to its best place only when there is this much room, in pixels. */
const ROOM = 14;
/** Further off than this only trouble is written on the map. */
const FAR = 62;
/** The room that the words at a blown bridge take, in pixels. */
const CUT = [128, 40];
/** The room that the bar of a fight takes, in pixels. */
const WIDE = 218;
const HIGH = 84;
/** Over a fight: what helps each side beside the swords, the bar between their dice, and what the round cost them. */
const CLASH = `<div class="top"><span></span><span class="blaze">${BLAZE}</span><span></span></div><div class="mid"><span></span><i><b></b></i><span></span></div><div class="says"><b></b><span></span><b></b></div>`;
/** Writes a part of a tag if it is new. A part that is written again also plays its animation again. */
function fill(el: Element, key: string, html: string) {
  const part = el as HTMLElement;
  if (part.dataset.is === key) return;
  part.dataset.is = key;
  part.innerHTML = html;
}
/** What helps a side, as small signs in its colour. */
const signs = (all: Factor[], side: number) =>
  all
    .map(
      (f) =>
        `<svg class="helps side${side} by-${f}" viewBox="0 0 16 16"><title>${NAMES[f]} helps ${sideName(side)}</title><path d="${SIGNS[f]}"/></svg>`,
    )
    .join("");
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
/** A town with forts. */
const WALLS = `<svg class="walls" viewBox="0 0 16 12" aria-hidden="true"><path d="M1 11V2h3v2.5h2.5V2h3v2.5H12V2h3v9z"/></svg>`;
/** A town with an airfield that is in use. */
const FIELD = `<svg class="walls" viewBox="0 0 16 16" aria-hidden="true"><path d="M7 1h2l.6 5L15 8v2l-5.6-.8L9 13l2 1.2V15H5v-.8L7 13l-.4-3.8L1 10V8l5.4-2z"/></svg>`;
/** A broken bridge, or a road that is cut, where there is no room for words. */
const GAP = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1 6h4l1 2-1 2M15 6h-4l-1 2 1 2M3 6v6M13 6v6M7 3l2 3"/></svg>`;
const CROSS = `<svg viewBox="0 0 30 34" aria-hidden="true"><path class="pole" d="M15 6v27M7 14h16"/></svg>`;
const STOCK = [
  ["fuel", "needFuel"],
  ["ammo", "needAmmo"],
  ["stores", "needStores"],
] as const;
const CARRIED = ["fuel", "ammo", "water"] as const;

export class Labels {
  private root: HTMLElement;
  private tags = new Map<string, Tag>();
  /** Where the panels are, so names do not show through them. */
  private panels: DOMRect[] = [];
  private looked = 0;
  private paper = false;
  /** The printed map lies over the land. */
  private over = false;
  /** Where each town's name went the last time: below, right, left, above, or further down. */
  private spots: number[] = [];
  /** Where the names of towns are now. */
  private names: Box[] = [];
  private fights = new Map<string, Known>();
  private war = -1;
  private desk: Desk;
  private camera: Camera;
  private ground: Ground;
  private army: Army;
  private counters: Counters;
  private flights: Flights;
  private grid: Grid;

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
    this.grid = new Grid(desk.session.catalog);
    [this.desk, this.camera, this.ground, this.army, this.counters] = [desk, camera, ground, army, counters];
  }

  private put(key: string, kind: string, html: string, x: number, z: number, lift: number, down = 0) {
    const tag = this.tag(key, kind, html);
    const [px, py, front] = this.camera.screen(x, this.ground.height(x, z) + lift, z);
    this.show(tag, px, py + down, front);
    return tag;
  }
  /** The tag of this name, made if need be, with its text and look. */
  private tag(key: string, kind: string, html: string) {
    let tag = this.tags.get(key);
    if (!tag) {
      const el = document.createElement("div");
      const [what, id] = key.split(":");
      if (what === "dump" || what === "town" || what === "fight" || what === "flight") el.dataset[what] = id;
      this.root.append(el);
      this.tags.set(
        key,
        (tag = { el, html: "", kind: "", used: true, wide: 0, high: 0, at: "", on: true, under: false }),
      );
    }
    tag.used = true;
    if (tag.html !== html) {
      tag.el.innerHTML = tag.html = html;
      tag.wide = 0;
    }
    if (tag.kind !== kind) {
      tag.el.className = tag.kind = kind;
      tag.wide = 0;
      tag.under = false;
    }
    return tag;
  }
  /** Puts the middle of the lower edge of a tag there. */
  private show(tag: Tag, px: number, py: number, front: boolean, hide = false) {
    const on = front && px > -90 && py > -40 && px < innerWidth + 90 && py < innerHeight + 60;
    if (on !== tag.on) tag.el.style.visibility = on ? "visible" : "hidden";
    tag.on = on;
    if (!on) return;
    const at = `translate(${px.toFixed(1)}px, ${py.toFixed(1)}px) translate(-50%, -100%)`;
    if (at !== tag.at) tag.el.style.transform = tag.at = at;
    const under =
      hide ||
      this.panels.some((r) => px > r.left - 34 && px < r.right + 34 && py > r.top - 2 && py < r.bottom + 26);
    if (under !== tag.under) tag.el.classList.toggle("under", under);
    tag.under = under;
  }

  /** Names of towns, the big ones first. Each takes the first place around its town that nothing else covers. */
  private towns(far: number) {
    const { session, menu } = this.desk;
    const { towns } = session.catalog;
    const taken = this.pieces(far);
    const names: Box[] = [];
    const fields = new Set(session.airfields.filter((f) => f.open > 0).map((f) => f.hex));
    const order = towns.map((_, i) => i).sort((a, b) => towns[b].size - towns[a].size);
    for (const i of order) {
      const [t, kind] = [session.towns[i], towns[i]];
      if (kind.size < 2 && far > SMALL_TOWNS) continue;
      const [x, y, front] = this.camera.screen(t.x, this.ground.height(t.x, t.z), t.z);
      // Far outside the view it needs no place. A tag that was not asked for is taken away.
      if (!front || x < -300 || y < -200 || x > innerWidth + 300 || y > innerHeight + 200) continue;
      const port =
        kind.port > 0 && far < 60
          ? `<i>${"▪".repeat(Math.ceil(t.level))}${"▫".repeat(Math.max(0, kind.levels - Math.ceil(t.level)))}</i>`
          : "";
      const due = far < 60 ? this.due(t) : "";
      const look = `town s${kind.size} ${session.vacant(i) ? "vacant" : t.side ? "cw" : "ax"}`;
      const tag = this.tag(
        `town:${i}`,
        look,
        `<span>${kind.name}${kind.fort > 0 && far < 60 ? WALLS : ""}${fields.has(t.hex) && far < 60 ? FIELD : ""}</span>${port}${due}${kind.wheat > 0 ? `<i class="wheat">${percent(Math.max(t.wheat, 0))}</i>` : ""}`,
      );
      // Read once for each new text, or the page would lay itself out again in every frame.
      if (!tag.wide) [tag.wide, tag.high] = [tag.el.offsetWidth, tag.el.offsetHeight];
      const { wide, high } = tag;
      const [, low] = this.camera.screen(t.x, 0, this.clear(t.x, t.z + 0.55));
      const [edge] = this.camera.screen(t.x + 1, this.ground.height(t.x, t.z), t.z);
      const [under, off] = [UNDER, BESIDE].map(([least, far_]) => Math.max(least, (edge - x) * far_));
      const beside = y + high / 2 - (port ? 4 : 0);
      const spots = [
        [x, y + under + high],
        [x + off + wide / 2, beside],
        [x - off - wide / 2, beside],
        [x, low + high],
      ];
      const box = ([px, py]: number[]): Box => [px - wide / 2, py - high, px + wide / 2, py];
      // A name stays on the map, and off its border.
      const [west] = this.camera.screen(0, 0, t.z);
      const [east] = this.camera.screen(this.camera.edge[0], 0, t.z);
      const free = (at: number[], room = 0) => {
        const [l, , r] = box(at);
        return l > west && r < east && !hits(taken, box(at), room);
      };
      // It stays where it was for as long as it can, so that names do not hop about.
      const was = this.spots[i] ?? 0;
      let spot = !menu && free(spots[was]) ? was : spots.findIndex((at) => free(at));
      if (free(spots[0], ROOM)) spot = 0;
      const lost = spot < 0;
      if (lost) spot = spots.length - 1;
      this.spots[i] = spot;
      const [px, py] = spots[spot];
      // A great city may lie over counters, but no name lies over another.
      const hide = lost && (kind.size < 3 || hits(names, box(spots[spot]), 0));
      this.show(tag, px, py, front, hide);
      if (!hide) {
        taken.push(box(spots[spot]));
        names.push(box(spots[spot]));
      }
    }
    this.names = names;
  }
  /** Why each unit does what it does, under its counter. Those that nobody sees are named as well. */
  private plans() {
    const { session } = this.desk;
    const stacked = new Map<number, number>();
    for (const m of this.desk.drawn())
      for (const n of m.notes) {
        const town = session.towns.findIndex((t) => t.hex === n.post);
        const to = town < 0 ? "its place" : session.catalog.towns[town].name;
        const why = wildWhy(session, m.side, n.why, to) ?? WHY[n.why][0].replace("{}", to);
        const look = `why ${m.side ? "cw" : "ax"} ${n.why}`;
        const piece = this.counters.group.visible ? this.counters.placed.get(n.id) : undefined;
        if (piece?.mesh.visible) {
          const { x, z } = piece.mesh.position;
          const [px] = this.camera.screen(x, this.ground.height(x, z), z);
          const [edge] = this.camera.screen(x + this.counters.size / 2, this.ground.height(x, z), z);
          this.put(`why:${n.id}`, look, why, x, z, 0, edge - px + 15);
          continue;
        }
        const above = stacked.get(n.hex) ?? 0;
        stacked.set(n.hex, above + 1);
        const [x, z] = this.grid.centre(n.hex);
        this.put(`why:${n.id}`, look, `<b>${shortName(session, n)}</b> ${why}`, x, z, 0, 14 + above * 15);
      }
  }
  /** The counters as they stand on the screen, with what is written above them. */
  private pieces(far: number): Box[] {
    const { placed, size, group } = this.counters;
    if (!group.visible || this.desk.menu) return [];
    const above = this.desk.settings.info && far < FAR ? 19 : 0;
    return [...placed.values()]
      .filter((p) => p.mesh.visible)
      .map((p) => {
        const { x, y, z } = p.mesh.position;
        const [px, py] = this.camera.screen(x, y + 0.1, z);
        const [edge] = this.camera.screen(x + size / 2, y + 0.1, z);
        const half = edge - px;
        return [px - half, py - half - above, px + half, py + half];
      });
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

    const paper = desk.settings.map !== "land" && !desk.menu;
    const over = desk.settings.map === "both" && !desk.menu;
    if (paper !== this.paper || over !== this.over) {
      this.root.classList.toggle("paper", paper);
      this.root.classList.toggle("over", over);
      // Ink letters have another size.
      for (const t of this.tags.values()) t.wide = 0;
    }
    [this.paper, this.over] = [paper, over];
    this.towns(far);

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
        this.put(`name:${id}`, `name ${nation}`, labelHtml(session, u), at.x, at.z, 0.3 + far * 0.012);
      }
    this.plans();
    this.dumps(far);
    this.graves();
    this.cuts(far);
    this.districts(far);
    this.sweep();
  }
  /** Whom the people of each district are for, on the map of who holds what. */
  private districts(far: number) {
    const { session, layer } = this.desk;
    if (layer !== "held" || far < 14) return;
    const { catalog, things } = session;
    for (const t of things) {
      if (catalog.things[t.kind] !== "district") continue;
      const name = catalog.districts[t.b].name;
      const html = `<b>${name}</b><i style="background:${shares(session.theatre.nations, Math.round(t.a * 100))}"></i>`;
      this.put(`people:${t.b}`, "people", html, t.x, t.z, 0, -34);
    }
  }
  /** Where guerrillas or engineers have cut a road or a railway, and for how long. A sign from far off, or in a crowd. */
  private cuts(far: number) {
    const { catalog, things } = this.desk.session;
    const signs: Box[] = [];
    const taken = far > FAR ? this.names : [...this.names, ...this.pieces(far)];
    for (const t of things) {
      const kind = catalog.things[t.kind];
      if (kind !== "cut" && kind !== "broken") continue;
      const left = days(t.a / catalog.stageSecs);
      const [head, more] =
        kind === "cut"
          ? ["Cut by guerrillas", `${catalog.bands[t.b].name}, ${left}`]
          : quirksOf(this.desk.session).gap && t.a > 60 * catalog.stageSecs
            ? ["No way over yet", "For tanks, guns and lorries"]
            : ["Bridge blown up", `Mended in ${left}`];
      const [x, y, front] = this.camera.screen(t.x, this.ground.height(t.x, t.z), t.z);
      if (!front) continue;
      const full: Box = [x - CUT[0] / 2, y + 44 - CUT[1], x + CUT[0] / 2, y + 44];
      const small: Box = [x - 9, y - 9, x + 9, y + 9];
      const words = far <= FAR && !hits([...taken, ...signs], full, 2);
      if (!words && hits([...this.names, ...signs], small, 0)) continue;
      signs.push(words ? full : small);
      const html = words
        ? `<b>${head}</b><span>${more}</span>`
        : `<span title="${head}. ${more}.">${GAP}</span>`;
      this.put(`cut:${t.hex}`, words ? "cut" : "cut sign", html, t.x, t.z, 0, words ? 44 : 9);
    }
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
      const named = d.town >= 0 && this.spots[d.town] !== 1 && this.spots[d.town] !== 2;
      const below = named ? (large ? 84 : 74) : large ? 38 : 28;
      this.put(`dump:${d.id}`, kind, `${goods}${first}`, d.x, large ? d.z : this.clear(d.x, d.z), 0, below);
    }
  }
  /** Where units gave up or were wiped out. */
  private graves() {
    const { session } = this.desk;
    for (const l of session.graves) {
      const gaveUp = l.how === "surrendered";
      const html = `${gaveUp ? WHITE : CROSS}<span>${nameHtml(session, l.id)} ${gaveUp ? "surrendered" : "destroyed"}</span>`;
      this.put(`grave:${l.id}`, "grave", html, l.x, l.z, 0, 0);
    }
  }
  /** What the next ships bring to a port. Nobody tells us about theirs, and not every war has them. */
  private due(t: Town) {
    const { session } = this.desk;
    if (!session.theatre.fleet || t.side !== 0 || t.ships < 0.02 || session.side === 1 || this.desk.menu)
      return "";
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
    const now = performance.now();
    if (this.war !== this.desk.wars) this.fights.clear();
    this.war = this.desk.wars;
    const shown: { hex: number; from: number[] }[] = [];
    const taken: [number, number][] = [];
    for (const b of session.battles) {
      if (!session.sight[b.hex]) continue;
      const from = session.attackers(b).filter((u) => u.side === b.side);
      const to = [...session.units.values()].filter((u) => u.side !== b.side && u.hex === b.hex);
      const [first, foe] = [from[0], to[0]];
      if (!first || !foe) continue;
      // Two that attack each other are in one fight, not two.
      if (shown.some((s) => from.some((u) => u.hex === s.hex) && s.from.includes(b.hex))) continue;
      shown.push({ hex: b.hex, from: from.map((u) => u.hex) });
      // The end of each side is where that side stands.
      const [look, style] = rope(b, first.x > b.x ? 1 - b.side : b.side);
      // Above all who fight, and what is written over them.
      const { placed, size, group } = this.counters;
      const spots = [...from, ...to].map((u) => (group.visible && placed.get(u.id)) || u);
      const top = Math.min(...spots.map((p) => p.z)) - (group.visible ? size * 0.52 : 0.3);
      const x = (Math.min(...spots.map((p) => p.x)) + Math.max(...spots.map((p) => p.x))) / 2;
      const words = this.desk.settings.info && far < FAR;
      let down = words ? -40 : -4;
      // Fights side by side: the later one goes above the other.
      const [px, py] = this.camera.screen(x, this.ground.height(x, top), top);
      const covers = ([ax, ay]: [number, number]) =>
        Math.abs(ax - px) < WIDE && Math.abs(ay - py - down) < HIGH;
      for (let i = 0; words && i < 3; i++) {
        const other = taken.find(covers);
        if (other) down = other[1] - py - HIGH;
      }
      taken.push([px, py + down]);
      const tag = this.put(`fight:${b.hex}`, `clash${words ? "" : " plain"}`, CLASH, x, top, 0, down);
      // Only what changed, so that the bar slides from round to round.
      const [helpers, middle, says] = tag.el.children;
      const bar = middle.children[1] as HTMLElement;
      if (bar.className !== look) bar.className = look;
      for (const [k, v] of Object.entries({ ...style, "--heat": heat(b) }))
        if (tag.el.style.getPropertyValue(k) !== v) tag.el.style.setProperty(k, v);
      this.remember(b, `${b.hex}:${b.side}`, { x, z: top, down, defenders: to.map((u) => u.id) });
      if (!words) continue;
      const [word, tone] = verdict(b, session.watching ? -1 : session.side);
      const say = housed(b) ? foothold(b) : word;
      fill(says.children[1], say, `<em class="${tone}">${say}</em>`);
      const { cost } = this.fights.get(`${b.hex}:${b.side}`)!;
      // The end of each side is where that side stands.
      const left = look.includes("left1") ? 1 : 0;
      [left, 1 - left].forEach((side, i) => {
        const [roll, lost] = side === b.side ? [b.diceAttacker, cost[0]] : [b.diceDefender, cost[1]];
        const signed = helps(b, side);
        const round = `${b.rounds}`;
        fill(helpers.children[i * 2], `${side}${signed.join()}`, signs(signed, side));
        fill(
          middle.children[i * 2],
          round,
          b.rounds ? dieOf(roll, side, `${SIDES[side]}: shot ${LUCK[face(roll) - 1]} in the last round`) : "",
        );
        fill(says.children[i * 2], round, lost < 0.5 ? "" : `<u>−${Math.round(lost)}%</u>`);
      });
    }
    this.finished(now, far);
  }
  private remember(b: Battle, key: string, at: Pick<Known, "x" | "z" | "down" | "defenders">) {
    const was = this.fights.get(key);
    const again = was && !was.ended && was.rounds <= b.rounds;
    const known: Known = again
      ? Object.assign(was, at)
      : {
          ...at,
          side: b.side,
          rounds: b.rounds,
          hurt: [b.hurtAttacker, b.hurtDefender],
          ended: 0,
          cost: [0, 0],
          how: ["", ""],
        };
    if (b.rounds > known.rounds) {
      const now = [b.hurtAttacker, b.hurtDefender];
      // A round takes its share of what was left.
      known.cost = known.hurt.map((was, i) => ((now[i] - was) / Math.max(100 - was, 1)) * 100) as [
        number,
        number,
      ];
      [known.rounds, known.hurt] = [b.rounds, [b.hurtAttacker, b.hurtDefender]];
    }
    this.fights.set(key, known);
  }
  /** Says for a while how a fight came out. */
  private finished(now: number, far: number) {
    const { session, settings } = this.desk;
    const on = new Set(session.battles.map((b) => `${b.hex}:${b.side}`));
    for (const [key, f] of this.fights) {
      if (on.has(key)) continue;
      const hex = Number(key.split(":")[0]);
      if (!f.ended) {
        f.ended = now;
        const held = f.defenders.some((id) => session.units.get(id)?.hex === hex);
        f.how = isWild(session) ? CHASED : outcome(f.side, held, session.watching ? -1 : session.side);
      }
      // Of what we cannot see we know no end, and one without a round is not worth a word.
      if (now - f.ended > ENDED || !f.rounds || !session.sight[hex] || session.speed > READABLE) {
        this.fights.delete(key);
        continue;
      }
      if (settings.info && far < FAR)
        this.put(`end:${key}`, `outcome ${f.how[1]}`, f.how[0], f.x, f.z, 0, f.down);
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
      // In a crowd the mark on the counter must do. The words are on its card, and under Issues.
      const p = settings.pieces === "models" ? undefined : this.counters.placed.get(u.id);
      const tight = !!p && (flees || !!bad?.alarm) && this.counters.crowded(u.id);
      if (tight && !does) continue;
      const html = `${does}${tight ? "" : flees ? (isWild(session) ? "Running" : "Falling back") : brief ? "" : bad?.alarm ? bad.text : `${cohesion}${goods.join("")}`}`;
      const kind = `info ${flees ? "flees" : does ? state : ""}${bad?.alarm ? " bad" : ""}`;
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
