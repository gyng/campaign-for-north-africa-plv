// What the player has open and picked. Panels, the map and the controls all share it.
import type { Core } from "../sim/core.ts";
import type { Chart } from "./newsmap.ts";
import type { Lamp } from "./flight.ts";
import type { Layer } from "../data/layers.ts";
import { type Film, type Print, Album, DULL, detail, develop } from "./album.ts";
import { Story } from "../data/story.ts";
import { latest, mapWeek, perIssue, fetchNews } from "../data/paper.ts";
import type { Shot, View } from "../render/photo.ts";
import { speakNative } from "../data/native.ts";
import { fullName, nearest, shelling, sideName } from "../data/words.ts";
import type { Reel } from "./reel.ts";
import type { Spoken } from "../audio/barks.ts";
import type { Situation } from "../data/barks.ts";
import type { Aim } from "../render/pip.ts";
import { Log } from "../data/log.ts";
import { useSyncExternalStore } from "react";
import type { Odds } from "../sim/core.ts";
import { type Note, type Op, opName, type Session, type Squadron, type Unit } from "../sim/session.ts";
import type { Setting, Terms } from "./link.ts";
import { type Settings, readSettings, writeSettings } from "./settings.ts";
import { Duel } from "../net/duel.ts";
import { Apm } from "./apm.ts";
import type { Step } from "./steps.ts";
import type { News } from "../data/words.ts";

export type Hover = {
  hex: number;
  x: number;
  z: number;
  px: number;
  py: number;
  plan: ReturnType<Core["plan"]>;
  odds: Odds | null;
};
/** Somewhere, and when something happened there. Without a time it is now. */
type Spot = { x: number; z: number; stage?: number; part?: number };
export type Panel = "air" | "ships" | "staff" | "places" | "stats" | "keys" | "log" | "calendar" | null;
export type SoundName =
  | "pick"
  | "order"
  | "no"
  | "done"
  | "page"
  | "unfold"
  | "leaf"
  | "fold"
  | "shutter"
  | "won"
  | "lost"
  | "good"
  | "bad"
  | "pasta"
  | "wine";
type Drag = { x0: number; y0: number; x1: number; y1: number };

export type Look = { what: "town" | "fight" | "column" | "ships"; id: number };
const LEARNT = "africa.learnt";

/** Milliseconds between two updates of the panels while the war runs. */
const REFRESH = 240;
/** Hexes from a click to the town that it is meant for. */
const NEAR = 1.2;
/** Hexes from an event to somebody who can stand for it in a picture. */
const SUBJECT = 2.5;
/** What the other player is told of a cheat. Not where a unit is, for that may be hidden. */
const CHEATS: Partial<Record<Op, string>> = {
  refit: "units made fresh",
  drop: "a unit moved at once",
  kill: "a unit destroyed",
  stock: "dumps filled",
  give: "a town given away",
  weather: "the weather changed",
  reveal: "the fog lifted or put back",
  computer: "a side handed to the computer or taken back",
  finish: "the war ended",
};
/** Between two times that the other player hears of the dev menu, in milliseconds. */
const HUSH = 15_000;
const pause = (ms: number) => new Promise((go) => setTimeout(go, ms));

export class Desk {
  readonly session: Session;
  /** The other player, if there is one. */
  readonly duel: Duel;
  apm = new Apm();
  /** The next click on the map is where to attack. */
  aiming = false;
  /** The next click says where helicopters put down the units that are picked. */
  flying = false;
  /** The next click names a target for the bombers. */
  bombing = false;
  /** Puts the cursor in the chat. */
  talk: () => void = () => {};
  /** Units picked, the first one first. */
  picked: number[] = [];
  dump: number | null = null;
  /** Something else on the map that is being looked at: a town by number, a fight by hex, or a truck column by id. */
  look: Look | null = null;
  readonly log = new Log();
  /** What of the to-do list is done. `picked` is the chain in hand, or none while the player picks. */
  chores = newChores();
  /** The step that the tutorial is at. */
  lesson = 0;
  teach(step: number) {
    this.lesson = step;
    this.touch();
  }
  hover: Hover | null = null;
  box: Drag | null = null;
  /** Units kept under 1 to 9. */
  groups: (number[] | undefined)[] = [];
  /** The first thing on the to-do list. The map marks its spot. */
  step: Step | null = null;
  /** Goes up with each new war. */
  wars = 0;
  supply = false;
  /** What is painted over the map. */
  layer: Layer | null = null;
  /** Only the land: no units, names or panels. */
  bare = false;
  /** The player has the camera in hand. */
  photo = false;
  film: Film = "old";
  /** Which way it looks, and from how high, 0 to 1. */
  view = { turn: 0.5, lift: 0.35 };
  /** The newspaper is open. */
  paper = false;
  /** All its issues side by side. */
  shelf = false;
  readonly album = new Album();
  photograph: (shot: Shot) => Promise<HTMLCanvasElement> = () => Promise.reject(new Error("no camera yet"));
  /** The land and its ways, for the map in the newspaper. */
  chart: Chart | null = null;
  /** The colour of the light outside. */
  lamp: () => Lamp = () => ({ r: 1, g: 0.9, b: 0.76 });
  hold: (hand: { yaw: number; pitch: number } | null) => void = () => {};
  /** What the main camera looks at. */
  middle: () => { x: number; z: number } = () => ({ x: 0, z: 0 });
  /** The last week whose paper was opened. */
  private read = 0;
  get unread() {
    return latest(this.session) > this.read;
  }
  placeName = (at: { x: number; z: number }) => nearest(this.session, at).name;
  readPaper = (week: number) => void (this.read = week);
  issueOf = (p: { stage: number }) => Math.floor(p.stage / perIssue());

  look3d(change: Partial<{ turn: number; lift: number }>) {
    this.view = { ...this.view, ...change };
    const { turn, lift } = this.view;
    this.hold(this.photo ? { yaw: (turn - 0.5) * 2 * Math.PI, pitch: 0.12 + lift * 1.3 } : null);
    this.touch();
  }
  private async take(shot: Shot, film: Film, at: Spot, own: boolean, more: Pick<Print, "view" | "who"> = {}) {
    const { wars } = this;
    const { stage, part } = { ...this.session.hud, ...at };
    const where = nearest(this.session, at).name;
    const plate = await this.photograph(shot);
    // It shows a war that is over.
    if (wars !== this.wars) return null;
    const picture = develop(plate, film);
    const facts = { stage, part, x: at.x, z: at.z, where, own, detail: detail(picture), ...more };
    const print = await this.album.add(picture, facts);
    this.touch();
    return print;
  }
  /** Takes what the player sees. */
  shoot = () => {
    const wide = 1920;
    this.sound("pick");
    return this.take(
      { wide, high: Math.round((wide * innerHeight) / innerWidth) },
      this.film,
      this.middle(),
      true,
    );
  };
  /** The newspaper's photographer goes to a place. On the paper map there is nothing to see but the map. */
  private press = async (aim: Spot, view: View) => {
    if (this.settings.map === "paper" && view !== "map") return null;
    // Nobody is on the map during a replay, and behind the menu it has no paper map.
    if (this.reel || (this.menu && view === "map")) return null;
    // A picture from close by is of somebody.
    const unit = view === "close" ? this.session.near(aim, SUBJECT) : undefined;
    if (view === "close" && !unit) return null;
    const who = unit && fullName(this.session, unit.id);
    return this.take({ wide: 720, high: 420, aim, view, unit: unit?.id }, "colour", aim, false, {
      view,
      who,
    });
  };
  /** An event in pictures: from close by if somebody is there, from the air, and from a rise if those show little. */
  cover = async (aim: Spot) => {
    const { wars } = this;
    // There will be a paper to read soon.
    void fetchNews().catch(() => {});
    /** False if another war began meanwhile. */
    const wait = async (ms: number) => {
      await pause(ms);
      return this.wars === wars;
    };
    const close = await this.press(aim, "close");
    if (!(await wait(1900))) return;
    const air = await this.press(aim, "air");
    if (!(await wait(1900))) return;
    // The map shows the front as it is now, so it is not for an old issue. Who plays on the paper map has no other
    // pictures, and may have it in the issue that has just come out as well.
    const week = this.issueOf({ ...this.session.hud, ...aim });
    const age = latest(this.session) - week;
    if (this.settings.map === "paper" ? age <= 1 : age === 0 && mapWeek(week)) await this.press(aim, "map");
    // Often dust hides everything. Once it has settled there may be more to see.
    if (Math.max(close?.detail ?? 0, air?.detail ?? 0) < DULL || !close) {
      if (await wait(1200)) await this.press(aim, "rise");
    }
  };
  /** The war that is over, being looked at again. */
  reel: Reel | null = null;
  /** Its colours, a pixel for each hex. */
  paint: Uint8Array | null = null;
  panel: Panel = null;
  menu = true;
  /** The player asked to read the enemy general's mind, and to see it on the map. */
  spy = false;
  plans = false;
  /** Generals of the computer whose thoughts may be shown: all when nobody plays, or when the player asked for it. */
  minds() {
    const { session } = this;
    const open = this.spy || session.watching || session.hud.over !== 0;
    return session.minds().filter((m) => open && (session.watching || m.side !== session.side));
  }
  /** What the player's own units do by themselves, where they were left to their commanders. */
  led() {
    const { session } = this;
    if (session.watching) return [];
    return session.minds().find((m) => m.side === session.side)?.notes ?? [];
  }
  /** What the player's staff would do. Units that act by themselves are in it with what they really do. */
  staff() {
    const { session } = this;
    const mind = session.watching || session.hud.over ? null : session.advised();
    if (!mind) return null;
    const led = new Map(this.led().map((n) => [n.id, n]));
    return { ...mind, notes: mind.notes.map((n) => led.get(n.id) ?? n) };
  }
  /** What is drawn on the map as plans. Units that act by themselves always say why. */
  drawn(): { side: number; notes: Note[] }[] {
    if (this.menu) return [];
    const own = { side: this.session.side, notes: this.led() };
    if (!this.plans) return own.notes.length && this.settings.info ? [own] : [];
    return [...this.minds(), this.staff() ?? own];
  }
  /** The dev menu is open. */
  dev = false;
  private lastSaid = -Infinity;
  /** Another player is told, though not twice for a slip of the finger. */
  openDev = (on = !this.dev) => {
    this.dev = on;
    if (!on) this.dropping = false;
    const now = performance.now();
    if (on && this.duel.on && now - this.lastSaid > HUSH && this.duel.say("opened the dev menu."))
      this.lastSaid = now;
    this.touch();
  };
  /** The next click puts the units that are picked down there. */
  dropping = false;
  /** What the picture costs. Set by main. */
  cost: () => { calls: number; triangles: number; programs: number; textures: number } = () => ({
    calls: 0,
    triangles: 0,
    programs: 0,
    textures: 0,
  });
  /** The page with every number is open. */
  hood = false;
  news: (News & { id: number; tick: number })[] = [];
  /** What the player has tried, for the first steps. */
  readonly seen = new Set<string>(JSON.parse(localStorage.getItem(LEARNT) ?? "[]"));
  settings = readSettings();
  /** The set-up that a link brought, until the player starts it or leaves it. It is not in the settings. */
  offer: Setting | null = null;
  /** How many times the map has been drawn. */
  frames = 0;
  muted = localStorage.getItem("africa.muted") === "on";
  toast: { text: string; id: number } | null = null;
  /** Set by main. */
  /** Shows a place in a small second view, inside this frame. */
  pip: (name: string, frame: HTMLCanvasElement | null, aim?: Aim) => void = () => {};
  /** What the news on screen is about. `G` goes there. */
  headline: { x: number; z: number } | null = null;
  goTo: (x: number, z: number, far?: number) => void = () => {};
  sound: (name: SoundName) => void = () => {};
  voice: (unit: Unit, situation: Situation) => void = () => {};
  /** The camera goes where the war is worth watching. */
  directed = false;
  /** What the director shows, why, and the fight that it is about. */
  scene: { title: string; why: string; hex: number } | null = null;
  /** The director holds the camera low, among the men. */
  low = false;
  /** The land shows as it would to somebody who stands there: with a sky, and without the lines of the map. */
  get filmed() {
    return (this.photo || this.low) && !this.menu;
  }
  readonly story = new Story();
  direct(on: boolean) {
    if (this.directed === on) return;
    this.directed = on;
    this.touch();
  }
  /** Orders just given and towns just fallen, which the map marks for a moment. */
  pings: { id: number; x: number; z: number; at: number; units: number[]; foe: boolean; town: boolean }[] =
    [];
  ping(x: number, z: number, { units = [] as number[], foe = false, town = false } = {}) {
    this.pings = [...this.pings.slice(-7), { id: ++this.ids, x, z, at: performance.now(), units, foe, town }];
  }
  /** Big words for a moment. */
  banner: { text: string; tone: "good" | "bad" | "plain"; id: number } | null = null;
  shout(text: string, tone: "good" | "bad" | "plain") {
    this.banner = { text, tone, id: ++this.ids };
    this.touch();
  }
  /** What somebody is saying, for the subtitle. */
  line: Spoken | null = null;
  /** Corners of what the camera sees, on the map. */
  frame: () => [number, number][] = () => [];
  private watchers = new Set<() => void>();
  private rev = 0;
  private told = 0;
  private ids = 0;

  constructor(session: Session) {
    this.session = session;
    this.duel = new Duel(session, this.touch);
    this.nameUnits();
    session.onCheat = (side, [op]) => {
      const who = side === this.duel.side ? "You" : sideName(side).replace("the", "The");
      const text = `${who} used the dev menu: ${CHEATS[opName(op) ?? "refit"]}.`;
      // Thirty units made fresh are one line, not thirty.
      const { said } = this.duel;
      if (said[said.length - 1]?.text !== text) this.duel.note(text);
    };
    session.onRefused = (no) => {
      this.say(`${session.catalog.refusals[no]}.`);
      this.sound("no");
    };
    // The sim moves on ten times a second and more. Panels need far less, but an order shows at once.
    session.watch(() => {
      // Nothing comes after the end of a war, so that must not be skipped.
      if (session.paused || session.over || performance.now() - this.told > REFRESH) this.touch();
    });
  }
  watch = (f: () => void) => {
    this.watchers.add(f);
    return () => void this.watchers.delete(f);
  };
  now = () => this.rev;
  /** What hangs on the pointer changes with every move of it, and only what is drawn beside it has to follow. */
  point(change: Partial<Pick<Desk, "hover" | "box">>) {
    Object.assign(this, change);
    this.moves++;
    for (const f of this.followers) f();
  }
  private moves = 0;
  private followers = new Set<() => void>();
  follow = (f: () => void) => {
    this.followers.add(f);
    return () => void this.followers.delete(f);
  };
  moved = () => this.moves;
  touch = () => {
    this.told = performance.now();
    this.rev++;
    for (const f of this.watchers) f();
  };
  set(
    change: Partial<
      Pick<
        Desk,
        | "supply"
        | "layer"
        | "bare"
        | "photo"
        | "film"
        | "paper"
        | "shelf"
        | "spy"
        | "plans"
        | "reel"
        | "panel"
        | "menu"
        | "hood"
        | "dropping"
        | "dump"
      >
    >,
  ) {
    Object.assign(this, change);
    if (change.supply) this.learn("supply");
    if (change.photo !== undefined) this.look3d({});
    this.touch();
  }
  /** What the player has done once is not taught again, in this war or the next. */
  learn(what: string) {
    if (this.seen.has(what)) return;
    this.seen.add(what);
    localStorage.setItem(LEARNT, JSON.stringify([...this.seen]));
  }
  forget = () => {
    this.seen.clear();
    localStorage.removeItem(LEARNT);
    this.chores = newChores();
    this.wars++;
    this.touch();
  };
  open(panel: Panel) {
    const same = this.panel === panel;
    if (panel && !same) this.learn(panel);
    this.sound("page");
    this.set({ panel: same ? null : panel });
  }
  openMenu = () => {
    // The other player's war goes on.
    if (!this.session.link) this.session.setPaused(true);
    this.set({ menu: true });
  };
  choose(change: Partial<Settings>) {
    this.settings = { ...this.settings, ...change };
    writeSettings(this.settings);
    if (change.names) this.nameUnits();
    this.touch();
  }
  /** The names show as soon as their languages are here. Without them they stay English. */
  private nameUnits() {
    const { units } = this.session.catalog;
    void speakNative(
      this.settings.names === "native",
      units.map((u) => u.people),
    )
      .catch(() => {})
      .then(this.touch);
  }
  /** How a war is played next: as the link says, or else as last time, by the rules that the campaign recommends unless
   * the player wanted others for it. */
  terms(scenario: number): Terms {
    const { scenarios, rulesets } = this.session.catalog;
    if (this.offer?.scenario === scenario) return this.offer.terms;
    const { clock, rules, help, skill, temper } = this.settings;
    const { key, rules: usual } = scenarios[scenario];
    return { clock, ruleset: rulesets[rules[key]] ? rules[key] : usual, help: help[key] ?? 0, skill, temper };
  }
  /** The player's own choice is remembered, also over a link. The rest of the link is not. */
  agree(scenario: number, { ruleset, help, ...rest }: Partial<Terms>) {
    if (this.offer) this.offer = { ...this.offer, terms: { ...this.offer.terms, ...rest } };
    const { key, rules: usual } = this.session.catalog.scenarios[scenario];
    if (help !== undefined) {
      if (this.offer?.scenario === scenario) this.offer.terms.help = help;
      return this.choose({ help: { ...this.settings.help, [key]: help } });
    }
    if (ruleset === undefined) return this.choose(rest);
    if (this.offer?.scenario === scenario) this.offer.terms.ruleset = ruleset;
    const { [key]: _, ...others } = this.settings.rules;
    this.choose({ rules: ruleset === usual ? others : { ...others, [key]: ruleset } });
  }
  mute = () => {
    this.muted = !this.muted;
    localStorage.setItem("africa.muted", this.muted ? "on" : "off");
    this.touch();
  };
  clear() {
    this.picked = [];
    this.news = [];
    this.look = null;
    this.line = null;
    this.log.entries = [];
    this.album.clear();
    this.story.reset();
    const { session: s } = this;
    if (!s.demo) {
      const { key, seed, side } = s.save;
      // Against another player the war is played again from the start, and has not caught up yet.
      const stage = this.duel.playing ? Infinity : s.hud.stage;
      void this.album.open(`${key}.${seed}.${side}`, stage, s.hud.part).then(() => this.touch());
    }
    this.read = 0;
    this.groups = [];
    this.apm = new Apm();
    this.aiming = this.flying = this.bombing = false;
    this.chores = newChores();
    this.lesson = 0;
    this.wars++;
    Object.assign(this, {
      dump: null,
      hover: null,
      box: null,
      supply: false,
      panel: null,
      toast: null,
      paper: false,
      photo: false,
    });
    this.hold(null);
    this.touch();
  }

  get units() {
    return this.picked.flatMap((id) => {
      const u = this.session.units.get(id);
      return u && u.side === this.session.side ? [u] : [];
    });
  }
  /** Units as the strip shows them: a battlegroup sits next to its division. */
  order(): Unit[] {
    const all = this.session.mine;
    const heads = all.filter((u) => u.parent < 0 || !this.session.units.has(u.parent));
    return heads
      .sort((a, b) => a.side - b.side || a.id - b.id)
      .flatMap((u) => [u, ...all.filter((g) => g.parent === u.id)]);
  }
  pickAll(ids: number[]) {
    if (!ids.length) return;
    this.apm.act();
    this.picked = ids;
    if (ids.length > 1) this.learn("several");
    Object.assign(this, { dump: null, look: null, panel: null });
    this.learn("select");
    this.answer("picked");
    this.touch();
  }
  pick(id: number, more = false) {
    const mine = this.session.units.get(id)?.side === this.session.side;
    this.apm.act();
    if (more && mine)
      this.picked = this.picked.includes(id) ? this.picked.filter((p) => p !== id) : [...this.picked, id];
    else this.picked = [id];
    this.dump = null;
    this.look = null;
    this.panel = null;
    if (mine) this.learn("select");
    if (this.units.length > 1) this.learn("several");
    this.answer("picked");
    this.touch();
  }
  /** One of those picked speaks for all. */
  private answer(situation: Situation) {
    this.sound(situation === "picked" ? "pick" : "order");
    const [u] = this.units;
    if (u) this.voice(u, situation);
  }
  pickDump(id: number) {
    this.learn("dump");
    this.picked = [];
    this.dump = id;
    this.look = null;
    this.panel = null;
    this.sound("pick");
    this.touch();
  }
  /** Opens the card of a town, a fight or a truck column. */
  inspect(what: Look["what"], id: number) {
    this.drop();
    this.look = { what, id };
    this.panel = null;
    this.sound("pick");
    this.touch();
  }
  /** The squadron in hand, if it is our own. */
  get squadron(): Squadron | null {
    const s = this.look?.what === "ships" && this.session.squadrons.get(this.look.id);
    return s && s.side === this.session.side ? s : null;
  }
  /** Gives the squadron in hand a task. A click on the sea has it cover that water, and one on the coast shell it. */
  sail(task: "home" | "cover" | "hunt" | "shell", hex = 0) {
    const s = this.squadron;
    if (!s) return;
    const { tasks, cols, row } = this.session.catalog;
    if (!this.send("sail", s.id * 4 + tasks.indexOf(task), hex) || !hex) return;
    const r = Math.floor(hex / cols);
    this.ping((hex % cols) + 0.5 * (r & 1), r * row, { units: [], foe: task === "shell" });
  }
  drop() {
    this.picked = [];
    this.look = null;
    this.dump = null;
    this.touch();
  }

  say(text: string) {
    this.toast = { text, id: ++this.ids };
    this.touch();
  }
  tell(n: News) {
    const last = this.news.at(-1);
    if (last?.text === n.text) return;
    this.news = [...this.news.slice(-39), { ...n, id: ++this.ids, tick: this.session.hud.tick }];
  }
  /** Gives an order, and says why if it is refused. */
  send(op: Op, a = 0, b = 0) {
    this.apm.act(true);
    const no = this.session.send(op, a, b);
    if (no) this.say(`${this.session.catalog.refusals[no]}.`);
    else this.learn(op);
    this.sound(no ? "no" : "order");
    return no === 0;
  }
  /** The same order for everyone picked, with one sound and at most one complaint. */
  each(op: Op, b = 0) {
    const { units, session } = this;
    if (!units.length) return;
    this.apm.act(true);
    const no = units.map((u) => session.send(op, u.id, b)).filter(Boolean);
    this.learn(op);
    if (no.length === units.length) {
      this.say(`${session.catalog.refusals[no[0]]}.`);
      return this.sound("no");
    }
    const foe = () =>
      [...session.units.values()].some((u) => u.hex === b && u.side !== units[0].side && u.seen);
    if (op === "move" || op === "queue") {
      const { cols, row } = session.catalog;
      const r = Math.floor(b / cols);
      this.ping((b % cols) + 0.5 * (r & 1), r * row, { units: units.map((u) => u.id), foe: foe() });
    }
    if (op === "move") this.answer(foe() ? "attack" : "move");
    else if (op === "delegate" && b) this.answer("delegate");
    else this.sound("order");
  }
  /** The second switch of a panel, which Shift and T turns. */
  other() {
    const { session, panel } = this;
    const { hud } = session;
    if (session.watching) return;
    if (panel === "staff") this.set({ plans: !this.plans });
    // These two can only be handed over here. An order of your own takes them back.
    if (panel === "ships" && session.cargo && hud.guns > 0) this.send("fleet", -1);
    if (panel === "air" && hud.parties > 0) this.send("raid", -1);
  }
  /** Who could take over what is on screen now, and whether they have. One switch and one key for all of it. */
  get helper(): { name: string; tip: string; on: boolean; set: (on: boolean) => void } | null {
    const { session, panel, dump } = this;
    const { hud, towns, catalog, watching, side } = session;
    if (watching) return null;
    if (panel === "air")
      return {
        name: "Delegate to air staff",
        tip: hud.airfields
          ? "They choose the airfields, the jobs and the targets. Targets that you pick stay. Any change to the jobs takes it back."
          : "They share the wings out by what is going on. Any change you make takes it back.",
        on: hud.autoAir > 0,
        set: (on) => this.send("autoAir", on ? 1 : 0),
      };
    if (panel === "staff")
      return {
        name: "Delegate the whole army",
        tip: "Every commander acts alone, as listed here. An order to a unit takes that unit back.",
        on: session.mine.length > 0 && session.mine.every((u) => u.delegated),
        set: (on) => {
          for (const u of session.mine) session.send("delegate", u.id, on ? 1 : 0);
        },
      };
    if (panel === "ships" && session.navy)
      return {
        name: "Delegate to the admiral",
        tip: "Squadrons guard the ways of your own ships, go for the enemy's, and shell the coast. An order to a squadron takes that one back.",
        on: [...session.squadrons.values()].every((s) => s.side !== side || !s.own),
        set: (on) => {
          if (on) this.send("sail", -1);
        },
      };
    if (panel === "ships" && !session.cargo)
      return {
        name: "Delegate to the admiral",
        tip: shelling(session),
        on: hud.autoFleet > 0,
        set: (on) => {
          if (on) this.send("fleet", -1);
        },
      };
    if (panel === "ships") {
      const port = towns.findIndex(
        (t, i) => catalog.towns[i].port > 0 && t.side === 0 && catalog.towns[i].size < 4,
      );
      return {
        name: "Delegate to supply staff",
        tip: "They load what the front uses most, and send it as far forward as is safe. Any change you make takes it back.",
        on: hud.autoMix > 0 && (port < 0 || hud.autoShips > 0),
        set: (on) => {
          if (on) this.send("mix", -1);
          else this.send("mix", Math.round(hud.fuelMix * 100), Math.round(hud.ammoMix * 100));
          if (port >= 0) session.send("ship", port, on ? -1 : Math.round(towns[port].ships * 100));
        },
      };
    }
    if (panel) return null;
    if (dump !== null ? session.dumps.get(dump)?.side === side : this.supply && !this.units.length)
      return {
        name: "Delegate to supply staff",
        tip: "Dumps follow your units, and empty ones behind the front are closed.",
        on: hud.autoDumps > 0,
        set: (on) => this.send("autoDumps", on ? 1 : 0),
      };
    const [u] = this.units;
    if (!u || this.look) return null;
    const { length } = this.units;
    const led = this.units.filter((v) => v.delegated).length;
    return {
      name: `Delegate to commander${length > 1 ? "s" : ""}${led && led < length ? ` (${led}/${length})` : ""}`,
      tip: "They move, fight and rest by themselves. Any order from you takes it back.",
      on: led === length,
      set: (on) => this.each("delegate", on ? 1 : 0),
    };
  }
  /** Every battlegroup picked goes back to its division. */
  rejoin() {
    const { units, session } = this;
    const no = units.filter((u) => u.parent >= 0).map((u) => session.send("join", u.id));
    if (!no.length) return;
    if (no.every(Boolean)) this.say(`${session.catalog.refusals[no[0]]}.`);
    else this.learn("join");
    this.sound(no.every(Boolean) ? "no" : "order");
  }
  /** Everyone picked pushes for this place, and fights whoever is there. */
  attack(hex: number, then = false) {
    this.aiming = false;
    for (const u of this.units) if (!u.pace) this.session.send("pace", u.id, 1);
    this.move(hex, then);
  }
  aim(on = this.units.length > 0) {
    this.aiming = on;
    this.flying = this.bombing = false;
    this.touch();
  }
  lift(on = this.units.length > 0) {
    this.flying = on;
    this.aiming = this.bombing = false;
    this.touch();
  }
  bomber(on = !this.bombing) {
    this.bombing = on;
    this.aiming = this.flying = false;
    this.touch();
  }
  /** Sends bombers for what is there: a unit, an airfield, a port, a town, or else the road. */
  bombard(hex: number, unit?: Unit) {
    this.bombing = false;
    const { session } = this;
    const { catalog, side, airfields, towns } = session;
    const [x, z] = session.grid.centre(unit?.hex ?? hex);
    const near = (t: { x: number; z: number; side: number }) =>
      t.side !== side && Math.hypot(t.x - x, t.z - z) < NEAR;
    const field = airfields.findIndex((f) => f.hex >= 0 && f.open >= 0 && near(f));
    const town = towns.findIndex(near);
    const port = town >= 0 && catalog.towns[town].port > 0 && catalog.towns[town].size < 4;
    const [aim, at] = unit
      ? (["unit", unit.id] as const)
      : field >= 0
        ? (["field", field] as const)
        : town >= 0
          ? ([port ? "port" : "town", town] as const)
          : (["road", hex] as const);
    if (this.send("target", catalog.aims.indexOf(aim), at)) {
      this.learn("wing");
      this.ping(x, z, { foe: true });
    }
    this.touch();
  }
  /** Helicopters take everyone picked there, one after the other. */
  fly(hex: number) {
    this.flying = false;
    for (const u of this.units) if (u.delegated) this.session.send("delegate", u.id, 0);
    this.each("fly", hex);
  }
  /** An order takes a unit back from its commander. */
  move(hex: number, then = false) {
    if (this.squadron) return this.sail(this.session.territory.terrain[hex] ? "shell" : "cover", hex);
    for (const u of this.units) if (u.delegated) this.session.send("delegate", u.id, 0);
    this.each(then ? "queue" : "move", hex);
    if (then) this.learn("move");
  }
}

/** `done`: when each step was finished. Finished stays finished, whatever is lost later. */
const newChores = () => ({
  picked: "first" as string | null,
  done: new Map<string, number>(),
  fresh: true,
});

export let desk: Desk;
export const openDesk = (session: Session) => (desk = new Desk(session));
/** Draws the panel again whenever the desk or the war changes. */
export function useDesk() {
  useSyncExternalStore(desk.watch, desk.now);
  return desk;
}
/** The same for what is drawn beside the pointer. */
export function usePointer() {
  useSyncExternalStore(desk.follow, desk.moved);
  return useDesk();
}
