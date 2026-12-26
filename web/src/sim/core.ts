// The wasm sim, its catalog, and windows onto its rows. The only file that knows the exports.
import type { Look, Nation } from "../data/look.ts";
/** What tells whose flag a unit flies. */
export type Fighter = Pick<UnitKind, "key" | "nation" | "people">;
export type UnitKind = {
  key: string;
  name: string;
  short: string;
  side: number;
  /** Whose look and tools it has. */
  nation: Nation;
  /** Where its men are from. */
  people: string;
  /** An animal: it lives off the land, takes no town and attacks nobody. */
  wild: boolean;
  stage: number;
  /** Its effort against others of its kind. More than 1 is men on bicycles. */
  stride: number;
  scenario: number;
  force: number[];
  /** The stage in which it is sent to another front, or 0. */
  leaves: number;
  /** New tanks: from which stage, and a row of `tankRules`. */
  rearm: [stage: number, tank: number][];
  /** It comes only while the enemy holds one of these towns. Empty for one that comes in any case. */
  roused: string[];
  /** What it is known for: rows of `Catalog.traits`. */
  traits: number[];
  /** What the officer who leads it is known for. */
  chief: number[];
};
export type TownKind = {
  key: string;
  name: string;
  size: number;
  /** How dense its houses are, 0 to 3. Above 0 it is fought for bit by bit. */
  streets: number;
  port: number;
  levels: number;
  fort: number;
  oasis: boolean;
  /** A hill or a pass, without houses. */
  bare: boolean;
  /** No soldiers are in it at first. See `Session.vacant`. */
  empty: boolean;
  /** How much wheat stands at a farm on the first day, or 0. */
  wheat: number;
  hex: number;
};
/** A country at war, with its own map, units and campaigns. */
export type Theatre = {
  key: string;
  name: string;
  sides: [string, string];
  flags: [string, string];
  /** Whose paint stands for each side. */
  nations: [Nation, Nation];
  /** What brings the goods of whoever starts at the edge of the map. */
  edge: string;
  /** The first side ships its goods, and chooses the ports. */
  fleet: boolean;
  /** Who can be sent to lead a unit, or nobody. */
  leader: string;
  regions: [string, string, string];
  /** Rain and storms cover the whole map. */
  wide: boolean;
  look: Look;
  /** From which stage the ice bears an army, or never, and how many hexes from the land. */
  ice: [from: number, reach: number];
  source: string;
  /** Its map in degrees: west, south, east, north. */
  frame: [number, number, number, number];
};
/** How a name is lettered: water in sloped capitals, land in upright ones, and so on. */
export type NameKind = "sea" | "region" | "sand" | "hills" | "place" | "well";
export type NameRow = {
  text: string;
  kind: NameKind;
  /** The height of its letters, in hexes. */
  size: number;
  /** The line it is written along. A single point is its middle. */
  points: [x: number, z: number][];
};
/** The margin of the printed map. */
export type SheetRow = {
  title: string;
  under: string;
  scale: string;
  corners: [string, string];
  notes: string[];
  /** Degrees at the north-west corner, and hexes in one degree. */
  west: number;
  north: number;
  lon: number;
  lat: number;
  /** Kilometres in a hex. */
  km: number;
};
export type Catalog = {
  /** What units and commanders are known for, and rows of it for the commander of each side. */
  traits: { key: string; name: string; about: string }[];
  leads: [number[], number[]];
  /** The units, the towns and most numbers here are those of one theatre: a row of `theatres`. */
  theatre: number;
  theatres: Theatre[];
  rulesets: { name: string; about: string; changes: string[] }[];
  hexKm: number;
  /** Of the middle of the map. */
  latitude: number;
  units: UnitKind[];
  towns: TownKind[];
  names: NameRow[];
  /** Real heights where a map has them: a letter for each hex, the metres between two letters, and how high they stand. */
  heights: { step: number; stands: number; rows: string };
  /** Lines that only the printed map has. */
  borders: { kind: "frontier" | "state" | "rail"; points: [x: number, z: number][] }[];
  /** Tunnels between towns: whose they are, or -1 where there are none, and the towns at both ends of each. */
  tunnels: { side: number; pairs: [a: number, b: number][] };
  sheet: SheetRow;
  /** Warships that move over the map. Most campaigns have none. */
  /** What the campaign has happen: the news of it, its headline, and the side that likes to hear it, or 2. */
  happenings: { tell: string; head: string; scenario: number; good: number; placed: boolean }[];
  /** Guerrillas. `stage` is when they begin. */
  bands: { key: string; name: string; side: number; stage: number; scenario: number }[];
  /** Parts of the country whose people take a side. `people` is how many live there, by share. */
  districts: { key: string; name: string; people: number; scenario: number }[];
  /** The side whose country at home grows tired of the war, or -1. */
  patience: number;
  squadrons: {
    key: string;
    name: string;
    short: string;
    side: number;
    guns: number;
    hull: number;
    /** Hexes in a stage. */
    speed: number;
    scenario: number;
  }[];
  tanks: string[];
  /** What each kind of tank is worth, in the same order. */
  tankRules: ({ name: string } & Record<"gun" | "armour" | "attack" | "defence" | "fuel" | "wear", number>)[];
  terrain: { name: string; foot: number; motor: number; wear: number; shift: number }[];
  groups: string[];
  works: string[];
  workCosts: [stages: number, ammo: number, stores: number][];
  thing: string[];
  things: string[];
  missions: string[];
  /** Airfields of campaigns that have them. `town` is -1 for one beyond the map. */
  airfields: { key: string; name: string; town: number; room: number; stage: number; scenario: number }[];
  /** What bombers can be sent for. */
  aims: ("unit" | "road" | "port" | "field" | "town")[];
  /** How far the fighters and the bombers of each side fly, in hexes. Empty without airfields. */
  airReach: [fighters: number, bombers: number][];
  goods: string[];
  refusals: string[];
  events: string[];
  /** Why a general has a unit do what it does. */
  whys: Why[];
  states: string[];
  unit: string[];
  dump: string[];
  column: string[];
  battle: string[];
  round: string[];
  town: string[];
  ship: string[];
  airfield: string[];
  target: string[];
  tasks: ("home" | "cover" | "hunt" | "shell")[];
  hud: string[];
  mark: string[];
  cols: number;
  rows: number;
  row: number;
  tickHz: number;
  stageSecs: number;
  stages: number;
  scenarios: {
    key: string;
    theatre: number;
    kind: "campaign" | "skirmish" | "lesson" | "draft";
    name: string;
    /** A few words for the list of campaigns. */
    line: string;
    about: string;
    from: string;
    to: string;
    stages: number;
    /** Days in a stage. */
    days: number;
    /** Men in a point of strength. */
    men: number;
    /** What each side must do. */
    goal: [axis: string, commonwealth: string];
    /** One unit of each people on each side. */
    parties: [first: Fighter[], other: Fighter[]];
    /** What each result means, the best one of the first side first. Small fights have none. */
    endings: string[];
    /** Where its numbers are from, if not where those of the whole theatre are. */
    origin: string;
    /** The ruleset that it is best played by, a row of `rulesets`. */
    rules: number;
    /** Whether the leader is there. */
    rommel: boolean;
    /** The stage in which he comes. */
    leaderFrom: number;
    /** Chance of each kind of weather in a stage. */
    weather: number[];
    /** Other chances later on: the first stage, then the same four. */
    seasons: [from: number, ...chances: number[]][];
  }[];
  week: number;
  brokenAt: number;
  /** Points in a step of strength. */
  scale: number;
  best: number;
  push: number;
  reach: number;
  lift: number;
  columnTrucks: number;
  roundSecs: number;
  tripoli: number;
  /** Tables: average losses and the chance of a retreat at each step of difference, effort by arm, and what a unit carries. */
  rules: Record<"steps" | "attacker" | "defender" | "retreat" | "carry", number[]> &
    Record<"foot" | "motor" | "armour" | "recon", number>;
  pace: number;
  double: number;
  barrage: number;
  holdLoss: number;
  attackEffort: number;
  defendEffort: number;
  rest: number;
  win: number;
  rommel: number;
  airCover: number;
  airStrike: number;
  airHunt: number;
  airWreck: number;
  airPort: number;
  airSea: number;
  airRecon: number;
  bombHarm: number;
  bombMoving: number;
  bombSeek: number;
  /** Hexes round a squadron where it decides whose ships pass. */
  seaReach: number;
  /** Flights of one helicopter for a point of men or guns, hexes it flies in a stage, and stages to load and unload once. */
  heliFlights: number;
  heliPace: number;
  heliLoad: number;
};

type Exports = {
  memory: WebAssembly.Memory;
  start(seed: number, side: number, scenario: number, ruleset: number): void;
  handicap(side: number): void;
  digest(): number;
  computer(side: number, on: number): void;
  step(): void;
  command(side: number, op: number, a: number, b: number): number;
  plan(unit: number, to: number): void;
  weigh(unit: number, hex: number): void;
  advise(): void;
  refresh(): void;
  view_ptr(which: number): number;
  view_len(which: number): number;
  layer_ptr(which: number): number;
  text_room(length: number): number;
  load_rules(): number;
  text_ptr(): number;
  catalog_ptr(): number;
  catalog_len(): number;
};

const VIEWS = [
  "units",
  "dumps",
  "columns",
  "battles",
  "towns",
  "hud",
  "events",
  "route",
  "odds",
  "history",
  "film",
  "mind",
  "advice",
  "things",
  "rounds",
  "ships",
  "airfields",
  "targets",
] as const;
/** See `Why` in the sim. */
export type Why =
  | "none"
  | "goes"
  | "holds"
  | "stands"
  | "gathers"
  | "strikes"
  | "breaksOff"
  | "fallsBack"
  | "rests"
  | "waits"
  | "trains"
  | "surrounds";
export type ViewName = (typeof VIEWS)[number];
const LAYERS = ["terrain", "road", "track", "rail", "sight", "fed", "fromSea", "stream", "sky"] as const;
export type LayerName = (typeof LAYERS)[number];

/** What tips an attack, in steps. Above zero helps the attacker. */
export type Odds = Record<
  "attack" | "defence" | "ground" | "dug" | "spirit" | "size" | "air" | "total" | "units",
  number
>;

export class Core {
  catalog: Catalog;
  private x: Exports;
  private ruleset = 0;

  private constructor(x: Exports, scenario: number) {
    this.x = x;
    x.start(1, 0, scenario, 0);
    this.catalog = this.read();
  }

  private read() {
    const at = this.x.catalog_ptr();
    return JSON.parse(this.text(at, this.x.catalog_len())) as Catalog;
  }

  /** With the catalog of the theatre that this campaign is in. */
  static async load({ scenario = 0, key }: { scenario?: number; key?: string } = {}): Promise<Core> {
    const file = await fetch(`./africa.wasm?${Date.now()}`);
    if (!file.ok) throw new Error(`The sim did not load (${file.status}).`);
    const { instance } = await WebAssembly.instantiate(await file.arrayBuffer());
    const x = instance.exports as unknown as Exports;
    // The rules are built in. While you work on them the page reads the files, so no build is needed.
    if (import.meta.env.DEV) {
      const reply = await fetch("./rules.toml", { cache: "no-store" });
      const rules = new TextEncoder().encode(await reply.text());
      const room = x.text_room(rules.length);
      new Uint8Array(x.memory.buffer, room, rules.length).set(rules);
      const wrong = x.load_rules();
      if (wrong)
        throw new Error(new TextDecoder().decode(new Uint8Array(x.memory.buffer, x.text_ptr(), wrong)));
    }
    const core = new Core(x, scenario);
    // A save knows its campaign by name, and that may have moved.
    const at = core.catalog.scenarios.findIndex((s) => s.key === key);
    if (at >= 0 && !core.here(at)) core.visit(at);
    return core;
  }

  /** From the bytes of the sim, outside a page. */
  static async from(bytes: BufferSource, scenario = 0): Promise<Core> {
    const { instance } = await WebAssembly.instantiate(bytes);
    return new Core(instance.exports as unknown as Exports, scenario);
  }

  private text(at: number, length: number) {
    return new TextDecoder().decode(new Uint8Array(this.x.memory.buffer, at, length));
  }

  /** Whether a campaign is on the map that the catalog is about. */
  here = (scenario: number) => this.catalog.scenarios[scenario]?.theatre === this.catalog.theatre;
  /** Goes to the map of another campaign. A page cannot follow, because its land is built once. */
  visit(scenario: number) {
    this.x.start(1, 0, scenario, 0);
    this.ruleset = 0;
    this.catalog = this.read();
  }
  start(seed: number, side: number, scenario = 0, ruleset = 0, help = 0) {
    if (!this.here(scenario)) throw new Error(`Campaign ${scenario} is on another map.`);
    this.x.start(seed, side, scenario, ruleset);
    this.x.handicap(help);
    if (ruleset === this.ruleset) return;
    this.ruleset = ruleset;
    this.catalog = this.read();
  }
  /** A number for the whole war, to compare two pages. */
  digest = () => this.x.digest() >>> 0;
  computer = (side: number, on: boolean) => this.x.computer(side, on ? 1 : 0);
  step = () => this.x.step();
  command = (side: number, op: number, a: number, b: number) => this.x.command(side, op, a, b);
  refresh = () => this.x.refresh();

  /** The hexes a unit would take, and the effort. By sea or by tunnel it is none, and `sea` or `below` is how many stages. Null if there is no way. */
  plan(unit: number, to: number) {
    this.x.plan(unit, to);
    const v = Array.from(this.view("route"));
    const effort = v.pop();
    if (effort === undefined) return null;
    if (effort >= 0) return { way: v, effort, sea: 0, below: 0 };
    // No campaign has both.
    return this.catalog.tunnels.side < 0
      ? { way: v, effort: 0, sea: -effort, below: 0 }
      : { way: v, effort: 0, sea: 0, below: -effort };
  }
  /** What the computer would do in the player's place. */
  advise() {
    this.x.advise();
    return this.view("advice");
  }
  odds(unit: number, hex: number): Odds | null {
    this.x.weigh(unit, hex);
    const v = this.view("odds");
    if (!v.length) return null;
    const [attack, defence, ground, dug, spirit, size, air, total, units] = v;
    return { attack, defence, ground, dug, spirit, size, air, total, units };
  }

  /** A window into wasm memory. Good until the next call. */
  view(name: ViewName): Float32Array {
    const i = VIEWS.indexOf(name);
    return new Float32Array(this.x.memory.buffer, this.x.view_ptr(i), this.x.view_len(i));
  }
  layer(name: LayerName): Uint8Array {
    const n = this.catalog.cols * this.catalog.rows;
    return new Uint8Array(this.x.memory.buffer, this.x.layer_ptr(LAYERS.indexOf(name)), n).slice();
  }
}
