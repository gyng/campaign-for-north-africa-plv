// Every model on the map by name. The shapes are made in models/, one file for each sort.
import type * as THREE from "three";
import { GUNS, GUN_MOUNTS } from "./models/guns.ts";
import type { Kit } from "./models/kit.ts";
import { MEN } from "./models/men.ts";
import { PLACES } from "./models/places.ts";
import { SHIPS } from "./models/ships.ts";
import { PLANES } from "./models/planes.ts";
import { type Mount, TANKS, TANK_MOUNTS } from "./models/tanks.ts";
import { JAPAN, JAPAN_MOUNTS } from "./models/japan.ts";
import { CASSINO, CASSINO_MOUNTS } from "./models/cassino.ts";
import { CRETE, CRETE_MOUNTS } from "./models/crete.ts";
import { BURMA, BURMA_MOUNTS } from "./models/burma.ts";
import { CHINA, CHINA_MOUNTS } from "./models/china.ts";
import { EMU, EMU_MOUNTS } from "./models/emu.ts";
import { FALKLANDS, FALKLANDS_MOUNTS } from "./models/falklands.ts";
import { FINLAND, FINLAND_MOUNTS } from "./models/finland.ts";
import { FULDA, FULDA_MOUNTS } from "./models/fulda.ts";
import { GRENADA, GRENADA_MOUNTS } from "./models/grenada.ts";
import { GULF, GULF_MOUNTS } from "./models/gulf.ts";
import { ITALY, ITALY_MOUNTS } from "./models/italy.ts";
import { KOREA, KOREA_MOUNTS } from "./models/korea.ts";
import { LATER, LATER_MOUNTS } from "./models/later.ts";
import { LUZON } from "./models/luzon.ts";
import { MALAYA, MALAYA_MOUNTS } from "./models/malaya.ts";
import { NORTH, NORTH_MOUNTS } from "./models/north.ts";
import { NORMANDY, NORMANDY_MOUNTS } from "./models/normandy.ts";
import { AFGHAN, AFGHAN_MOUNTS } from "./models/afghan.ts";
import { IWO, IWO_MOUNTS } from "./models/iwo.ts";
import { RHINE, RHINE_MOUNTS } from "./models/rhine.ts";
import { OLYMPIC, OLYMPIC_MOUNTS } from "./models/olympic.ts";
import { ROTORCRAFT } from "./models/rotorcraft.ts";
import { VIETNAM, VIETNAM_MOUNTS } from "./models/vietnam.ts";
import { SOVIET, SOVIET_MOUNTS } from "./models/soviet.ts";
import { WEST, WEST_MOUNTS } from "./models/west.ts";
import { CAR_MOUNTS, WHEELS } from "./models/wheels.ts";

const FIGHTERS = {
  ...TANKS,
  ...LATER,
  ...ITALY,
  ...WEST,
  ...SOVIET,
  ...WHEELS,
  ...GUNS,
  ...MEN,
  ...PLANES,
  ...JAPAN,
  ...CHINA,
  ...OLYMPIC,
  ...BURMA,
  ...MALAYA,
  ...KOREA,
  ...NORTH,
  ...VIETNAM,
  ...FINLAND,
  ...LUZON,
  ...FALKLANDS,
  ...NORMANDY,
  ...GULF,
  ...FULDA,
  ...EMU,
  ...CASSINO,
  ...CRETE,
  ...ROTORCRAFT,
  ...GRENADA,
  ...IWO,
  ...RHINE,
  ...AFGHAN,
};
export type Fighter = keyof typeof FIGHTERS;
export type ModelName = Fighter | keyof typeof PLACES | keyof typeof SHIPS;
export const FIGHTER_NAMES = Object.keys(FIGHTERS) as Fighter[];

const made = Object.entries(FIGHTERS).map(([name, kit]: [string, Kit]) => [name, kit.done()]);
/** Fighters are in metres and face +x. Places have sizes of their own. */
export const MODELS = { ...Object.fromEntries(made), ...PLACES, ...SHIPS } as Record<
  ModelName,
  THREE.BufferGeometry
>;

/** Where turrets sit and where shells come out. */
export const MOUNTS: Partial<Record<ModelName, Mount>> = {
  ...TANK_MOUNTS,
  ...LATER_MOUNTS,
  ...ITALY_MOUNTS,
  ...WEST_MOUNTS,
  ...SOVIET_MOUNTS,
  ...CAR_MOUNTS,
  ...GUN_MOUNTS,
  ...JAPAN_MOUNTS,
  ...CHINA_MOUNTS,
  ...OLYMPIC_MOUNTS,
  ...BURMA_MOUNTS,
  ...MALAYA_MOUNTS,
  ...KOREA_MOUNTS,
  ...NORTH_MOUNTS,
  ...VIETNAM_MOUNTS,
  ...FINLAND_MOUNTS,
  ...FALKLANDS_MOUNTS,
  ...NORMANDY_MOUNTS,
  ...GULF_MOUNTS,
  ...GRENADA_MOUNTS,
  ...IWO_MOUNTS,
  ...AFGHAN_MOUNTS,
  ...FULDA_MOUNTS,
  ...EMU_MOUNTS,
  ...CASSINO_MOUNTS,
  ...CRETE_MOUNTS,
  ...RHINE_MOUNTS,
};
export const turretOf = (name: ModelName) => {
  const turret = `${name}Turret` as ModelName;
  return MODELS[turret] ? turret : undefined;
};
