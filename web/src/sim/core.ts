// The wasm sim, its catalog, and windows onto its rows. The only file that knows the exports.
export type UnitKind = {
  key: string;
  name: string;
  short: string;
  side: number;
  nation: "german" | "italian" | "commonwealth";
  stage: number;
  scenario: number;
  force: number[];
};
export type TownKind = {
  key: string;
  name: string;
  size: number;
  port: number;
  levels: number;
  fort: number;
  oasis: boolean;
  hex: number;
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
  units: UnitKind[];
  towns: TownKind[];
  names: NameRow[];
  /** Frontiers, as lines. */
  borders: [x: number, z: number][][];
  sheet: SheetRow;
  tanks: string[];
  /** What each kind of tank is worth, in the same order. */
  tankRules: ({ name: string } & Record<"gun" | "armour" | "attack" | "defence" | "fuel" | "wear", number>)[];
  terrain: { name: string; foot: number; motor: number; wear: number; shift: number }[];
  groups: string[];
  missions: string[];
  goods: string[];
  refusals: string[];
  events: string[];
  states: string[];
  unit: string[];
  dump: string[];
  column: string[];
  battle: string[];
  town: string[];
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
    kind: "campaign" | "skirmish" | "lesson";
    name: string;
    about: string;
    from: string;
    to: string;
    stages: number;
    /** What each side must do. */
    goal: [axis: string, commonwealth: string];
    /** Whether Rommel is there to lead. */
    rommel: boolean;
  }[];
  week: number;
  brokenAt: number;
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
};

type Exports = {
  memory: WebAssembly.Memory;
  start(seed: number, side: number, scenario: number): void;
  digest(): number;
  computer(side: number, on: number): void;
  step(): void;
  command(side: number, op: number, a: number, b: number): number;
  plan(unit: number, to: number): void;
  weigh(unit: number, hex: number): void;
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
] as const;
export type ViewName = (typeof VIEWS)[number];
const LAYERS = ["terrain", "road", "track", "rail", "sight", "fed", "fromSea"] as const;
export type LayerName = (typeof LAYERS)[number];

/** What tips an attack, in steps. Above zero helps the attacker. */
export type Odds = Record<
  "attack" | "defence" | "ground" | "dug" | "spirit" | "size" | "air" | "total" | "units",
  number
>;

export class Core {
  readonly catalog: Catalog;
  private x: Exports;

  private constructor(x: Exports) {
    this.x = x;
    const at = x.catalog_ptr();
    this.catalog = JSON.parse(this.text(at, x.catalog_len())) as Catalog;
  }

  static async load(): Promise<Core> {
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
    return new Core(x);
  }

  /** From the bytes of the sim, outside a page. */
  static async from(bytes: BufferSource): Promise<Core> {
    const { instance } = await WebAssembly.instantiate(bytes);
    return new Core(instance.exports as unknown as Exports);
  }

  private text(at: number, length: number) {
    return new TextDecoder().decode(new Uint8Array(this.x.memory.buffer, at, length));
  }

  start = (seed: number, side: number, scenario = 0) => this.x.start(seed, side, scenario);
  /** A number for the whole war, to compare two pages. */
  digest = () => this.x.digest() >>> 0;
  computer = (side: number, on: boolean) => this.x.computer(side, on ? 1 : 0);
  step = () => this.x.step();
  command = (side: number, op: number, a: number, b: number) => this.x.command(side, op, a, b);
  refresh = () => this.x.refresh();

  /** The hexes a unit would take, and the effort. Null if there is no way. */
  plan(unit: number, to: number) {
    this.x.plan(unit, to);
    const v = Array.from(this.view("route"));
    const effort = v.pop();
    return effort === undefined ? null : { way: v, effort };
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
