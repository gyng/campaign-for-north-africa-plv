// Which 3D models stand for an army. What each country has is in `data/<country>/page/forces.toml`.
import type { UnitKind } from "../sim/core.ts";
import type { ModelName } from "../render/models.ts";
import type { WARSHIPS } from "../render/models/ships.ts";
import type { Nation } from "./look.ts";
import { FORCES, SQUADRONS_IN } from "./made/forces.ts";

/** In the order of the sim. */
const ARMS = ["armour", "motor", "foot", "recon"] as const;
/** One model, or a list that goes round. */
type Models = ModelName | ModelName[];
/** Men have a model for each thing that they do: `alliedWalker`, `alliedKneeler` and `alliedTeam`. */
type Man = ModelName extends infer M ? (M extends `${infer Name}Walker` ? Name : never) : never;
/** Animals are none of these. `render/mobs.ts` draws them, and the name is for their sounds. */
type Beast = "emu";
/** For each squadron of a campaign, its ships from the first to the last. */
export type Ships = Record<string, (keyof typeof WARSHIPS)[]>;
export type Tanks = Record<string, Models>;
/** What a force has. */
type Has = {
  /** With a unit. `trucks` is how many it shows, whatever its size. */
  truck?: Models;
  trucks?: number;
  gun?: Models;
  at?: Models;
  car?: Models;
  man?: Man | Man[] | Beast;
  /** What his rifle sounds like, where the model also stands for men of an earlier war. */
  rifles?: "automatic";
  /** On a bicycle or a horse. Those with horses ride to the fight too. */
  rider?: ModelName;
  horses?: boolean;
  /** Lorries on the road from a base. */
  supply?: Models;
  fighter?: ModelName;
  bomber?: ModelName;
  /** Against bridges, rail yards and towns. */
  heavy?: ModelName;
  /** Drops men and supplies. */
  drop?: ModelName;
  /** Shells the coast. */
  fleet?: keyof typeof WARSHIPS;
  /** Comes into a port, and onto a beach. */
  cargo?: Models;
  lander?: ModelName;
  /** Brings whole units, before the landers. */
  trooper?: ModelName;
  /** Helicopters, where a side has some. The small ones carry most of what flies, and now and then a large one goes. */
  helis?: ModelName[];
};
export type Force = Has & {
  nation: Nation;
  arm?: (typeof ARMS)[number];
  unit?: string;
  named?: string;
  people?: string;
  from?: string;
};

/** The ships of a squadron. */
export const shipsOf = (country: string, squadron: string) => SQUADRONS_IN[country]?.[squadron] ?? [];

/** The one for place `n` in a line. */
export const nth = <T extends string>(of: T | T[], n: number): T =>
  typeof of === "string" ? of : of[n % of.length];

const fits = (f: Force, nation: Nation, day: string, unit?: UnitKind, arm?: number) =>
  f.nation === nation &&
  (!f.from || day >= f.from) &&
  (!f.arm || (arm !== undefined && ARMS[arm] === f.arm)) &&
  (!f.unit || (!!unit && new RegExp(f.unit).test(unit.key))) &&
  (!f.named || (!!unit && new RegExp(f.named).test(unit.name))) &&
  (!f.people || unit?.people === f.people);

const known = new Map<string, Has>();
/** What the army of a nation has in a country, on a day such as 1941-03-24. */
export function forceOf(country: string, nation: Nation, day: string): Has {
  const key = `${country} ${nation} ${day}`;
  let has = known.get(key);
  if (!has) {
    has = Object.assign({}, ...(FORCES[country] ?? []).filter((f) => fits(f, nation, day)));
    known.set(key, has as Has);
  }
  return has as Has;
}

/** By unit, because every man on the map asks in every frame. */
const units = new WeakMap<UnitKind, Map<string, Has>>();
/** The same for one unit. Its arm changes when it gets tanks, or loses them. */
export function unitHas(country: string, unit: UnitKind, day = "", arm?: number): Has {
  let all = units.get(unit);
  if (!all) units.set(unit, (all = new Map()));
  const key = day + (arm ?? "");
  let has = all.get(key);
  if (!has) {
    has = Object.assign({}, ...(FORCES[country] ?? []).filter((f) => fits(f, unit.nation, day, unit, arm)));
    all.set(key, has as Has);
  }
  return has as Has;
}
