// One war. Everything the player does goes through `send`, which logs it, so the seed and the log
// rebuild the war after a hot swap or from a save.
import { FLAGS } from "../data/look.ts";
import { DRESS } from "../data/made/look.ts";
import { settle } from "../data/words.ts";
import { Grid } from "./hex.ts";
import { Territory } from "./territory.ts";
import type { Lockstep } from "../net/lockstep.ts";
import { type Order, PAUSE, type Setup, SPEED, TURN } from "../net/protocol.ts";
import { EACH, Tracks } from "./tracks.ts";
import { Core, type Catalog, type ViewName, type Why } from "./core.ts";

export const OPS = {
  move: 0,
  halt: 1,
  pace: 2,
  stance: 3,
  detach: 4,
  join: 5,
  found: 6,
  priority: 7,
  blow: 8,
  air: 9,
  mix: 10,
  ship: 11,
  lead: 12,
  autoDumps: 13,
  queue: 14,
  delegate: 15,
  autoAir: 16,
  /** What sort of general the computer is for side `a`. */
  general: 17,
  /** Unit `a` begins the piece of work `b`, a row of `catalog.works`, or stops when `b` is -1. */
  work: 18,
  /** The fleet shells hex `a`, or the admiral decides when it is -1. */
  fleet: 19,
  /** Raiders go for dump `a`, or the staff decide when it is -1. */
  raid: 20,
  /** A squadron and its task, `id * 4 + task`, at hex `b`. The admiral takes all of them back when `a` is -1. */
  sail: 21,
  /** Helicopters take unit `a` to hex `b`. */
  fly: 22,
  /** Aircraft bomb unit `a` of the enemy, or the staff pick one when it is -1. */
  bomb: 23,
  /** Bombers go for a target: `a` is a row of `catalog.aims`, and `b` which one. After the last row it is a place in `targets`
   * that is called off. */
  target: 24,
  // From here on they are cheats of the dev menu. See `cheat.rs`.
  refit: 40,
  drop: 41,
  kill: 42,
  stock: 43,
  give: 44,
  weather: 45,
  reveal: 46,
  computer: 47,
  finish: 48,
} as const;
export const isCheat = (op: number) => op >= OPS.refit && op <= OPS.finish;
export const opName = (op: number) => (Object.keys(OPS) as Op[]).find((k) => OPS[k] === op);
export type Op = keyof typeof OPS;
/** As the sim numbers them. */
export const SKILLS = ["easy", "normal", "hard"] as const;
export const TEMPERS = ["steady", "bold", "careful"] as const;
export type Skill = (typeof SKILLS)[number];
export type Temper = (typeof TEMPERS)[number];
/** Ticks between two looks of the staff at the war. */
const ADVISE = 50;
/** What a general of the computer thinks. Attack points it can send and that it knows of, and what each unit is for. */
/** What one unit was given to do, and what its commander makes of it. */
export type Note = {
  id: number;
  row: number;
  group: number;
  arm: number;
  hex: number;
  /** Where it heads now. That is not its task when it attacks or falls back. */
  post: number;
  task: number;
  why: Why;
  /** What spoke for it and against. What they are depends on `why`: see `Reason` in brain.rs. */
  has: number;
  needs: number;
};
const MOODS = ["forward", "weak", "buildsUp", "sits"] as const;
export type Mind = {
  side: number;
  free: number;
  known: number;
  /** Attack points it asks for before it goes forward. */
  dare: number;
  mood: (typeof MOODS)[number];
  /** How the war would end for it now, 3 to -3, and with the towns it means to take. */
  now: number;
  best: number;
  take: number[];
  /** Towns that the enemy would have to take to do better. */
  keep: number[];
  /** Towns of the enemy, what they are worth to it, and the defence points it knows of there. */
  wants: { town: number; worth: number; guard: number }[];
  keeps: { town: number; need: number; sent: number }[];
  notes: Note[];
};
type Entry = [tick: number, op: number, a: number, b: number];
export type Save = {
  /** A row of `catalog.scenarios`. */
  scenario?: number;
  /** Its key, because a new version may have more campaigns before it. Old saves have none. */
  key?: string;
  /** A row of `catalog.rulesets`. */
  ruleset?: number;
  /** The side with a handicap in its favour, from 1. 0 or nothing is nobody. */
  help?: number;
  seed: number;
  side: number;
  tick: number;
  strict: boolean;
  log: Entry[];
};

/** The campaign of a save, as a row of `catalog.scenarios`, or -1 when this version does not have it. */
export function placeOf({ key, scenario = 0 }: Pick<Save, "key" | "scenario">, { scenarios }: Catalog) {
  // Only saves from before 0.7 have no key.
  if (key !== undefined) return scenarios.findIndex((s) => s.key === key);
  return scenarios[scenario] ? scenario : -1;
}

type Row<K extends string> = Record<K, number>;
export type Unit = Row<
  | "id"
  | "row"
  | "group"
  | "parent"
  | "side"
  | "arm"
  | "tank"
  | "x"
  | "z"
  | "hex"
  | "seen"
  | "state"
  | "men"
  | "tanks"
  | "guns"
  | "at"
  | "cars"
  | "strength"
  | "broken"
  | "effort"
  | "allowance"
  | "cohesion"
  | "spirit"
  | "morale"
  | "fuel"
  | "ammo"
  | "stores"
  | "water"
  | "pace"
  | "stance"
  | "goal"
  | "wait"
  | "dump"
  | "led"
  | "dug"
  | "fed"
  | "size"
  | "heading"
  | "canArmour"
  | "canInfantry"
  | "canGuns"
  | "canRecon"
  | "hot"
  | "delegated"
  | "next"
  | "last"
  | "attack"
  | "defence"
  | "antiTank"
  | "burns"
  | "eats"
  | "drinks"
  | "ringed"
  | "can"
  | "work"
  | "done"
  | "green"
  | "fake"
  | "train"
  | "scouted"
  | "lift"
  | "lifted"
  | "jam"
  | "learned"
>;
/** Mines, wells, prisoners and more. `kind` is a row of `catalog.things`; see `THINGS` in the sim. */
export type Thing = Row<"kind" | "hex" | "x" | "z" | "side" | "a" | "b">;
/** A squadron. See `SHIP` in the sim: `task` is a row of `catalog.tasks`, and below zero for the enemy's. */
export type Squadron = Row<
  | "id"
  | "row"
  | "side"
  | "hex"
  | "x"
  | "z"
  | "next"
  | "task"
  | "goal"
  | "hull"
  | "wait"
  | "port"
  | "own"
  | "fights"
>;
/** An airfield. See `AIRFIELD` in the sim: `open` is 1 when it can be used, 0 while it is cleared, and -1 before it is built. */
export type Airfield = Row<"row" | "hex" | "x" | "z" | "side" | "fighters" | "bombers" | "fit" | "open">;
/** What bombers of this side go for. `does` is what they do to it in a stage. */
export type Target = Row<"aim" | "at" | "hex" | "x" | "z" | "chosen" | "does">;
export type Dump = Row<
  | "id"
  | "hex"
  | "x"
  | "z"
  | "side"
  | "base"
  | "town"
  | "fuel"
  | "ammo"
  | "stores"
  | "water"
  | "needFuel"
  | "needAmmo"
  | "needStores"
  | "needWater"
  | "source"
  | "priority"
  | "want"
  | "have"
  | "units"
  | "far"
  | "flown"
  | "flownFrom"
>;
export type Column = Row<"id" | "side" | "x" | "z" | "to" | "loaded" | "trucks" | "heading">;
export type Battle = Row<
  | "hex"
  | "x"
  | "z"
  | "side"
  | "edge"
  | "wait"
  | "rounds"
  | "hurtAttacker"
  | "hurtDefender"
  | "attack"
  | "defence"
  | "ground"
  | "dug"
  | "spirit"
  | "size"
  | "air"
  | "rawAttack"
  | "rawDefence"
  | "diceAttacker"
  | "diceDefender"
  | "diceStay"
  | "needStay"
  | "grip"
>;
export type Town = Row<"hex" | "x" | "z" | "side" | "level" | "ships" | "grip" | "rubble" | "wheat">;
/** What is counted for each side: towns taken, whole units lost, retreats, and truck points lost. */
export type Tally = "towns" | "beaten" | "retreats" | "trucksLost";
export type Hud = Row<
  | "tick"
  | "stage"
  | "part"
  | "sky"
  | "region"
  | "trucks"
  | "idle"
  | "atSea"
  | "toShips"
  | "landed"
  | "sunk"
  | "fuelMix"
  | "ammoMix"
  | "storesMix"
  | "autoMix"
  | "autoShips"
  | "autoDumps"
  | "standing"
  | "over"
  | "cover"
  | "strike"
  | "roads"
  | "ports"
  | "sea"
  | "recon"
  | "wings"
  | "quay"
  | "riskTripoli"
  | "riskNear"
  | "riskFar"
  | "lost"
  | "killed"
  | "rommel"
  | "autoAir"
  | `${Tally}${0 | 1}`
  | "guns"
  | "sailing"
  | "atCoast"
  | "autoFleet"
  | "parties"
  | "ready"
  | "autoRaids"
  | `taken${0 | 1}`
  | "helis"
  | "heliSky"
  | "heliNeed"
  | "flownOut"
  | "airWar"
  | "target"
  | "chosen"
  | "harm"
  | "mending"
  | "flak"
  | "foeFlak"
  | "away0"
  | "away1"
  | "embarking"
  | "mood"
  | "patience"
  | "menLost"
  | "airfields"
  | "fighters"
  | "bombers"
  | "fightersFull"
  | "bombersFull"
  | "stranded"
  | "lostFights"
  | "lostGuns"
  | "lostGround"
  | "lostWear"
  | "foeFighters"
  | "foeBombers"
  | "foeLost"
  | "skyShare"
  | "frontX"
  | "frontZ"
  | `fly${0 | 1 | 2 | 3 | 4 | 5}`
>;
/** A round that was just fought. The attacker only learns from `needStay` how it came out: see `ROUND` in the sim. */
export type Rolled = Row<
  | "hex"
  | "side"
  | "edge"
  | "costAttacker"
  | "costDefender"
  | "diceAttacker"
  | "diceDefender"
  | "diceStay"
  | "needStay"
>;
export type GameEvent = {
  type: string;
  x: number;
  z: number;
  a: number;
  b: number;
  hex: number;
  /** With an event of type `round`. */
  rolled?: Rolled;
};

/** The side of somebody who watches both. */
export const WATCHER = 2;
/** Two hexes that touch are closer than this. */
const BESIDE = 1.3;
const DEMO_TICKS = 2400;
export const SPEEDS = [1, 2, 4, 8];
/** As fast as the machine can, up to this many times. Only for a war without another player. */
export const FULL = 64;
export const PACES = [...SPEEDS, FULL];
/** Milliseconds in a frame that the clock may take at full speed, so that the picture still moves. */
const SPARE = 10;
/** Milliseconds in a frame for catching up. */
const HASTE = 30;
/** Turns behind from which a page catches up without telling the news of each moment: half a minute. */
const FAR = 300;
/** Milliseconds of a replay between two looks at the page. */
const SLICE = 250;

export class Session {
  core: Core;
  seed = 1;
  side = 0;
  /** Which campaign, as a row of `catalog.scenarios`. */
  scenario = 0;
  ruleset = 0;
  /** The side with a handicap in its favour, from 1. */
  help = 0;
  /** Another person plays the other side, over the network. */
  /** Begun by two people. Their orders are in the room and not in `log`, so it cannot be saved, even when one is left. */
  shared = false;
  link: Lockstep | null = null;
  /** An order was turned down only when its turn came. */
  onRefused: (refusal: number) => void = () => {};
  /** Seconds that the next turn has been late. */
  late = 0;
  private spent = 0;
  /** Ticks played of this turn, and whether the other player knows that it is done. */
  private stepped = 0;
  private told = true;
  /** A save is being played again. The clock, orders and the next save wait for it. */
  loading = false;
  /** Full real time: no pause and no speeds. */
  strict = false;
  paused = true;
  speed = 1;
  /** The menu's backdrop: the computer plays both sides. */
  demo = true;
  hud = {} as Hud;
  units = new Map<number, Unit>();
  dumps = new Map<number, Dump>();
  columns: Column[] = [];
  battles: Battle[] = [];
  towns: Town[] = [];
  things: Thing[] = [];
  airfields: Airfield[] = [];
  targets: Target[] = [];
  squadrons = new Map<number, Squadron>();
  sight: Uint8Array = new Uint8Array(0);
  /** Which squadron each was, also after it is gone. */
  readonly sailed = new Map<number, number>();
  /** Who each unit is, also after it is gone. */
  readonly names = new Map<number, { row: number; group: number; arm: number }>();
  onEvent: (e: GameEvent) => void = () => {};
  log: Entry[] = [];
  private debt = 0;
  private watchers = new Set<() => void>();
  /** Goes up at every change that panels should show. */
  rev = 0;

  constructor(core: Core) {
    this.core = core;
    settle(core.catalog, this.scene);
    this.grid = new Grid(core.catalog);
    this.territory = new Territory(this);
  }

  get catalog(): Catalog {
    return this.core.catalog;
  }
  get over() {
    return this.hud.over !== 0;
  }
  /** The campaign or skirmish that is being fought. */
  get scene() {
    return this.catalog.scenarios[this.scenario];
  }
  readonly grid: Grid;
  /** Where it is fought. */
  get theatre() {
    return this.catalog.theatres[this.catalog.theatre];
  }
  /** Whether a town shows no flag, because no soldiers are in it. The Germans came to the abbey of Monte Cassino only when
   * it had been bombed. */
  vacant(i: number): boolean {
    const { side, rubble } = this.towns[i];
    return this.catalog.towns[i].empty && side === 1 && rubble < 0.5;
  }
  /** The flag of each side today. Until the first Germans landed at Tripoli, the war in the desert was Italy's, and the
   * South Koreans fought under their own flag until there was a United Nations Command on 7 July 1950. */
  get flags(): [string, string] {
    const { flags, look, key } = this.theatre;
    const today = Date.parse(this.scene.from) + this.hud.stage * this.scene.days * 86400000;
    if (look === "ridges" && today < Date.parse("1950-07-07")) return [flags[0], "southkorean"];
    if (DRESS[key]?.dated) return flags.map((f) => FLAGS[f] ?? f) as [string, string];
    return look === "desert" && today < Date.parse("1941-02-14") ? ["italian", flags[1]] : flags;
  }
  /** The tutorial, which is not kept. */
  get lesson() {
    return !this.demo && this.scene.kind === "lesson";
  }
  /** Nobody here gives orders. */
  /** Whether this side sends cargo over the sea, and whether it has ships of any kind. */
  get cargo() {
    return this.side === 0 && this.theatre.fleet;
  }
  get ships() {
    return this.cargo || this.hud.guns > 0 || this.navy;
  }
  /** Whether this campaign gives this side squadrons. Not under every ruleset. */
  get navy() {
    const { squadrons } = this.catalog;
    const listed = squadrons.some(
      (s) => s.scenario === this.scenario && (this.watching || s.side === this.side),
    );
    return listed && this.catalog.rulesets[this.ruleset]?.changes.every((c) => c !== "seas.on=false");
  }
  get watching() {
    return this.side === WATCHER;
  }
  get mine() {
    return [...this.units.values()].filter((u) => this.watching || u.side === this.side);
  }

  /** The unit nearest to a place that can be seen, no further off than `reach` hexes. */
  near(at: { x: number; z: number }, reach: number) {
    const off = (u: Unit) => Math.hypot(u.x - at.x, u.z - at.z);
    const all = [...this.units.values()].filter((u) => off(u) < reach);
    return all.toSorted((a, b) => off(a) - off(b))[0] as Unit | undefined;
  }

  /** Who attacks a hex. Where the enemy is going is hidden, so those of theirs who fight next to it count. */
  attackers(b: { hex: number; x: number; z: number }) {
    const attacking = this.catalog.states.indexOf("attacking");
    const near = (u: Unit) => Math.hypot(u.x - b.x, u.z - b.z) < BESIDE;
    return [...this.units.values()].filter(
      (u) => u.state === attacking && u.hex !== b.hex && (u.goal === b.hex || (u.goal < 0 && near(u))),
    );
  }

  /** The dumps a unit lives on: the one it draws from, the one that fills that, and so on back to a port. */
  route(u: Unit): Dump[] {
    const way: Dump[] = [];
    for (let d = this.dumps.get(u.dump); d && !way.includes(d); d = this.dumps.get(d.source)) way.push(d);
    return way;
  }
  /** The fight a unit is in: the one it leads to the enemy, or else the one that came to it. */
  fightOf(u: Unit) {
    return (
      this.battles.find((b) => b.side === u.side && this.attackers(b).some((a) => a.id === u.id)) ??
      this.battles.find((b) => b.side !== u.side && b.hex === u.hex)
    );
  }

  /** Where units were thrown out of, and when. The sim moves them at once, so this is for the eye. */
  private fled = new Map<number, { x: number; z: number; tick: number }>();
  flee(id: number, { x, z }: { x: number; z: number }) {
    this.fled.set(id, { x, z, tick: this.hud.tick });
  }
  /** Units that were lost, and where. They stay marked for a while. */
  private lost: { id: number; x: number; z: number; how: string; tick: number }[] = [];
  lose(id: number, how: string, { x, z }: { x: number; z: number }) {
    this.lost = [...this.graves, { id, x, z, how, tick: this.hud.tick }];
  }
  get graves() {
    const { roundSecs, tickHz } = this.catalog;
    return this.lost.filter((l) => this.hud.tick - l.tick < roundSecs * tickHz * 4);
  }
  /** Where a unit has just been thrown out of, for about as long as a round lasts. */
  fleeing(u: Unit) {
    const from = this.fled.get(u.id);
    const { roundSecs, tickHz } = this.catalog;
    return from && this.hud.tick - from.tick < roundSecs * tickHz * 1.25 ? from : undefined;
  }

  /** How units, dumps and fights have gone lately. */
  readonly tracks = new Tracks();
  territory: Territory;
  /** Without a page there is no land to build, so one session can go from map to map. */
  roams = false;

  watch = (f: () => void) => {
    this.watchers.add(f);
    return () => void this.watchers.delete(f);
  };
  touch() {
    this.rev++;
    for (const f of this.watchers) f();
  }

  /** What the dev menu has changed in this war: whether it was used at all, who sees everything, and whom the computer
   * leads. */
  cheats = { used: false, bare: [false, false], led: [false, false] };
  /** An order of the other player as well, once it has worked. */
  onCheat: (side: number, order: Order) => void = () => {};
  private cheated(op: number, a: number, b: number) {
    if (!isCheat(op)) return;
    this.cheats.used = true;
    if (op === OPS.reveal) this.cheats.bare[a] = b > 0;
    if (op === OPS.computer) this.cheats.led[a] = b > 0;
  }

  begin(
    seed: number,
    side: number,
    { strict = false, demo = false, scenario = 0, ruleset = 0, help = 0 } = {},
  ) {
    Object.assign(this, {
      seed: seed >>> 0,
      side,
      scenario,
      ruleset,
      help,
      strict,
      demo,
      log: [],
      paused: false,
      speed: 1,
    });
    Object.assign(this, { shared: false, link: null, debt: 0, late: 0, spent: 0, stepped: 0, told: true });
    if (this.roams && !this.core.here(scenario)) {
      this.core.visit(scenario);
      this.territory = new Territory(this);
    }
    settle(this.catalog, this.scene);
    const led = [side !== 0, side !== 1].map((on) => on || demo);
    this.cheats = { used: false, bare: [false, false], led };
    // Else units of the last war keep their places in the order, and the first is no longer the lead.
    this.units.clear();
    this.squadrons.clear();
    this.dumps.clear();
    this.names.clear();
    this.tracks.clear();
    this.territory.clear();
    this.fled.clear();
    this.lost = [];
    this.core.start(this.seed, side, scenario, ruleset, help);
    if (demo) {
      // The menu opens on a war that is under way.
      this.core.computer(side, true);
      for (let i = 0; i < DEMO_TICKS; i++) this.core.step();
    }
    this.read(false);
    this.territory.keep();
    this.touch();
  }

  /** Begins a war between two people. It stands still until one of them starts the clock. */
  meet({ strict, scenario, ruleset, help }: Setup, seed: number, side: number) {
    this.begin(seed, side, { strict, scenario, ruleset, help });
    this.shared = true;
    for (const s of [0, 1]) this.core.computer(s, false);
    this.cheats.led = [false, false];
    this.paused = !strict;
  }

  /** The sides that the computer runs. */
  get rivals() {
    return this.watching ? [0, 1] : [1 - this.side];
  }
  /**
   * Says what sort of generals the computer has. It is in the save, like an order. The seed picks one of any sort,
   * because the same seed must give the same war.
   */
  appoint(skill: Skill, temper: Temper | "any") {
    for (const side of this.rivals) {
      const kind =
        temper === "any"
          ? Math.floor(this.seed / TEMPERS.length ** side) % TEMPERS.length
          : TEMPERS.indexOf(temper);
      this.send("general", side, kind + 4 * SKILLS.indexOf(skill));
    }
  }
  /** What sort of general the computer has for a side. */
  general(side: number): { skill: Skill; temper: Temper } {
    const last = this.log.findLast(([, op, a]) => op === OPS.general && a === side);
    const sort = last?.[3] ?? 4;
    return { skill: SKILLS[sort >> 2], temper: TEMPERS[sort % 4] };
  }
  /** Zero when it worked, or a row of `catalog.refusals`. */
  send(op: Op, a = 0, b = 0): number {
    if (this.loading) return 0;
    if (this.link) {
      this.link.order([OPS[op], a, b]);
      this.hope();
      this.touch();
      return 0;
    }
    const refusal = this.core.command(this.side, OPS[op], a, b);
    if (refusal === 0) {
      this.log.push([this.hud.tick, OPS[op], a, b]);
      this.cheated(OPS[op], a, b);
      this.read(false);
    }
    this.touch();
    return refusal;
  }

  setPaused(on: boolean) {
    if (this.strict && on) return;
    if (this.link) return this.link.order([PAUSE, on ? 1 : 0, 0]);
    this.paused = on;
    this.touch();
  }
  setSpeed(speed: number) {
    if (this.strict) return;
    if (this.link) return this.link.order([SPEED, speed, 0]);
    this.speed = speed;
    this.paused = false;
    this.touch();
  }

  /** Shows own orders at once, while they are still on their way to their turn. */
  private hope() {
    for (const [op, a, b] of this.link?.pending ?? []) {
      const u = this.units.get(a);
      if (!u || u.side !== this.side) continue;
      if (op === OPS.move) u.goal = u.last = b;
      else if (op === OPS.halt) u.goal = u.last = -1;
      else if (op === OPS.pace) u.pace = b;
      else if (op === OPS.stance) u.stance = b;
      else if (op === OPS.delegate) u.delegated = b;
    }
  }
  /** The computer takes over a side whose player has left. */
  solo(side: number) {
    this.link = null;
    this.core.computer(side, true);
  }
  /** Runs one tick, with everything that hangs on it. */
  private tick() {
    this.core.step();
    this.read(true);
    this.track();
  }
  /** One tick for a page that is far behind. It looks at the war only now and then, or it would never catch up. */
  private blind() {
    this.core.step();
    if (++this.unseen < this.beat) return;
    this.unseen = 0;
    this.read(false);
    this.track();
  }
  private unseen = 0;
  /** Both pages play the turns that the room sends. Pause and speed are orders as well. */
  private together(link: Lockstep, seconds: number) {
    const length = TURN / 1000;
    const until = performance.now() + HASTE;
    let moved = false;
    this.spent += seconds * link.rate;
    for (;;) {
      // After a break there are many turns to catch up with.
      const hurry = link.behind;
      const ticks = this.paused ? 0 : Math.round(length * this.catalog.tickHz * this.speed);
      const due = hurry ? ticks : Math.min(ticks, Math.floor((ticks * this.spent) / length + 1e-6));
      const step = link.ready > FAR ? () => this.blind() : () => this.tick();
      for (; this.stepped < due && !this.over; this.stepped++, moved = true) step();
      if (this.over || (!hurry && this.spent < length)) break;
      if (!this.told) link.played();
      this.told = true;
      const orders = link.take();
      if (!orders) {
        this.spent = length;
        this.late += seconds;
        break;
      }
      this.told = false;
      this.late = this.stepped = 0;
      this.spent = hurry ? 0 : this.spent - length;
      for (const [side, ...order] of orders) this.obey(side, order);
      if (performance.now() > until) break;
    }
    if (moved) this.touch();
  }
  private obey(side: number, [op, a, b]: Order) {
    if (op === PAUSE) this.paused = a > 0 && !this.strict;
    else if (op === SPEED) {
      if (!this.strict && SPEEDS.includes(a)) Object.assign(this, { speed: a, paused: false });
    } else {
      const refusal = this.core.command(side, op, a, b);
      if (refusal && side === this.side) this.onRefused(refusal);
      if (!refusal && isCheat(op)) {
        this.cheated(op, a, b);
        this.onCheat(side, [op, a, b]);
      }
    }
    if (side === this.side) this.link?.settle();
    this.read(false);
    this.touch();
  }

  /** Runs some ticks at once, whatever the clock says. Not with another player. */
  run(ticks: number) {
    if (this.link) return;
    for (let i = 0; i < ticks && !this.over; i++) this.tick();
    this.touch();
  }
  advance(seconds: number) {
    if (this.loading) return;
    if (this.link && !this.over) return this.together(this.link, seconds);
    if (this.paused || this.over) return;
    this.debt += Math.min(seconds, 0.1) * this.speed * this.catalog.tickHz;
    const was = this.hud.tick;
    const until = performance.now() + SPARE;
    while (this.debt >= 1 && !this.over) {
      this.debt -= 1;
      this.tick();
      // What does not fit into this frame is left out, and not owed.
      if (this.speed > SPEEDS.at(-1)! && performance.now() > until) this.debt = 0;
    }
    const { tick } = this.hud;
    if (tick !== was && (this.over || Math.floor(tick / 3) !== Math.floor(was / 3))) this.touch();
  }

  /** Ticks between two moments of the small graphs. */
  private get beat() {
    return Math.round((this.catalog.stageSecs * this.catalog.tickHz) / EACH);
  }
  private track() {
    if (this.hud.tick % this.beat === 0) this.tracks.note(this);
    this.territory.note(this.hud.tick);
  }

  get save(): Save {
    const { seed, side, strict, log, scenario, ruleset, help } = this;
    return { scenario, key: this.scene.key, ruleset, help, seed, side, strict, log, tick: this.hud.tick };
  }
  /** Rebuilds a war from its save. */
  load(save: Save) {
    for (const _ of this.replay(save));
  }
  /** The same a little at a time, for a war of many months. `show` is told how far it is, and waits for the page. */
  async loadSlowly(save: Save, show: (share: number) => Promise<unknown>) {
    this.loading = true;
    try {
      let until = performance.now() + SLICE;
      for (const share of this.replay(save)) {
        if (performance.now() < until) continue;
        await show(share);
        until = performance.now() + SLICE;
      }
    } finally {
      this.loading = false;
    }
    this.touch();
  }
  /** Plays a save again, and stops now and then to say how far it is. */
  private *replay(save: Save) {
    const { ruleset = 0, help = 0, seed, side, strict, log, tick } = save;
    const scenario = placeOf(save, this.catalog);
    this.begin(seed, side, { strict, scenario, ruleset, help });
    this.log = log;
    let next = 0;
    for (let now = 0; now <= tick; now++) {
      for (; log[next]?.[0] === now; next++) {
        const [, op, a, b] = log[next];
        if (!this.core.command(side, op, a, b)) this.cheated(op, a, b);
      }
      if (now === tick) break;
      this.core.step();
      if ((now + 1) % this.beat) continue;
      this.read(false);
      this.track();
      yield now / tick;
    }
    this.read(false);
    this.touch();
  }
  /** Puts a new sim under the war in progress and replays it to the same tick. */
  swap(core: Core) {
    const { save, paused, speed, demo } = this;
    this.core = core;
    if (demo) this.begin(save.seed, save.side, { demo, scenario: save.scenario });
    else this.load(save);
    this.paused = paused;
    this.speed = speed;
    this.touch();
  }

  /** Every moment kept so far: for each side, its force, tons in dumps, trucks and towns. */
  /** What the computer's generals think, one for each side that it runs. Look at `mayRead` before showing it. */
  minds(): Mind[] {
    return this.readMinds(this.core.view("mind"));
  }
  private hint: { mind: Mind | null; stamp: string } = { mind: null, stamp: "" };
  /** What the computer would do in the player's place. Worked out again every few seconds of the war. */
  advised(): Mind | null {
    const stamp = `${this.save.seed} ${this.scenario} ${Math.floor(this.hud.tick / ADVISE)}`;
    if (this.hint.stamp !== stamp) this.hint = { mind: this.readMinds(this.core.advise())[0] ?? null, stamp };
    return this.hint.mind;
  }
  private readMinds(v: Float32Array): Mind[] {
    const all: Mind[] = [];
    for (let i = 0; i < v.length;) {
      const [side, free, known, dare, mood, now, best, towns, goals, units, takes, guards] = v.subarray(
        i,
        (i += 12),
      );
      const [take, keep] = [takes, guards].map((n) => [...v.subarray(i, (i += n))]);
      const row = <T>(n: number, wide: number, make: (r: Float32Array) => T) =>
        Array.from({ length: n }, () => make(v.subarray(i, (i += wide))));
      const keeps = row(towns, 3, ([town, need, sent]) => ({ town, need, sent }));
      const wants = row(goals, 3, ([town, worth, guard]) => ({ town, worth, guard }));
      const notes = row(units, 10, ([id, row, group, arm, hex, post, task, why, has, needs]) => ({
        id,
        row,
        group,
        arm,
        hex,
        post,
        task,
        why: this.catalog.whys[why],
        has,
        needs,
      }));
      all.push({ side, free, known, dare, mood: MOODS[mood], now, best, take, keep, wants, keeps, notes });
    }
    return all;
  }
  history(): Float32Array {
    return this.core.view("history").slice();
  }

  private rows(view: ViewName, names: string[], take: (row: number, v: Float32Array) => object) {
    const v = this.core.view(view);
    const count = v.length / names.length;
    for (let i = 0; i < count; i++) {
      const at = i * names.length;
      const into = take(at, v) as Record<string, number>;
      for (let k = 0; k < names.length; k++) into[names[k]] = v[at + k];
    }
    return count;
  }
  private keyed(view: ViewName, names: string[], into: Map<number, object>) {
    const here = new Set<number>();
    this.rows(view, names, (at, v) => {
      const id = v[at];
      here.add(id);
      let row = into.get(id);
      if (!row) into.set(id, (row = {}));
      return row;
    });
    for (const id of into.keys()) if (!here.has(id)) into.delete(id);
  }
  private listed(view: ViewName, names: string[], into: object[]) {
    let i = 0;
    into.length = this.rows(view, names, () => (into[i++] ??= {}));
  }

  private read(emit: boolean) {
    const { core, catalog } = this;
    core.refresh();
    this.rows("hud", catalog.hud, () => this.hud);
    this.keyed("units", catalog.unit, this.units);
    this.keyed("dumps", catalog.dump, this.dumps);
    this.keyed("ships", catalog.ship, this.squadrons);
    this.listed("columns", catalog.column, this.columns);
    this.listed("battles", catalog.battle, this.battles);
    this.listed("towns", catalog.town, this.towns);
    this.listed("things", catalog.thing, this.things);
    this.listed("airfields", catalog.airfield, this.airfields);
    this.listed("targets", catalog.target, this.targets);
    for (const u of this.units.values())
      if (!this.names.has(u.id)) this.names.set(u.id, { row: u.row, group: u.group, arm: u.arm });
    for (const q of this.squadrons.values()) this.sailed.set(q.id, q.row);
    this.hope();
    if (this.hud.tick % 5 === 0 || !emit) {
      this.sight = core.layer("sight");
    }
    if (!emit) return;
    const e = core.view("events").slice();
    const rounds: Rolled[] = [];
    this.listed("rounds", catalog.round, rounds);
    let next = 0;
    for (let i = 0; i < e.length; i += 6) {
      let type = catalog.events[e[i]];
      // On Iwo Jima about one man in a hundred was taken prisoner, and no Japanese unit gave up as a whole.
      if (type === "surrendered" && this.theatre.key === "iwo" && e[i + 4] === 1) type = "destroyed";
      this.onEvent({
        type,
        x: e[i + 1],
        z: e[i + 2],
        a: e[i + 3],
        b: e[i + 4],
        hex: e[i + 5],
        rolled: type === "round" ? rounds[next++] : undefined,
      });
    }
  }
}
