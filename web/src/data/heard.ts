// What each model on the map sounds like: its guns, its engine on the ground and in the air, and an animal on its feet. Which models an army has
// is in `data/<country>/page/forces.toml`, so a campaign picks its sounds with its models. `tools/tests/sounds.test.mjs` names
// every model that somebody has and that is missing here.
import { type Bed, type Cue, at, cue } from "./sound.ts";

const [mg, tank, gun, pak] = [cue("mg", -10, 3), cue("tank", -7, 5), cue("gun", -5, 5), cue("pak", -9, 3)];
const [plane, jet] = [cue("plane", -11, 2), cue("jet", -9)];
const cannon = cue("cannon", -10, 2);

/** Turns a list of models with their sounds into a table by model. */
const table = <T>(rows: [T, string][]): Record<string, T> =>
  Object.fromEntries(rows.flatMap(([sound, models]) => models.split(" ").map((m) => [m, sound])));

/** By tank, gun, car or man. A shot of a fight is one of these. */
export const GUNS = table<Cue[]>([
  // Men with bolt-action rifles, and with automatic ones.
  [
    [cue("rifles", -9, 3), mg],
    "axis allied japanese tommy slouch chinese para marine winter finn soviet korean volunteer settler digger goum jaeger leatherneck",
  ],
  [[cue("autos", -10, 3), mg], "automatic mujahid soldado kevlar pith bush arvn"],
  [[mg], "marmon scoutCar jeep lanchester tankette carden m113 k63 mk6 beiwagen carrier lvtp7 lvt4"],
  [[at(0.8, mg)], "btr70 dshk"],
  [[at(0.9, mg)], "lewis lewisLorry"],
  // From 20 mm to 30 mm.
  [[cannon], "sdkfz222 ab41 bradley warrior marder bmp2 panzer2 bofors zu23"],
  [[pak], "pak38 gun47 pounder2 gun57 type94Gun gun37 pak36 gun45"],
  [[at(0.82, pak)], "pak40 flak88 recoilless"],
  [[cue("missile", -7, 2)], "milan humveeTow"],
  // Tanks by the size of their guns.
  [
    [at(1.15, tank)],
    "m13 a13 a10 crusader matilda valentine stuart hago type89 m1917 medium t26 bt7 ba10 panzer38 bmp1 bmd1",
  ],
  [
    [tank],
    "panzer3 panzer4 panzer4Long panzer4Late stug grant sherman lee easy8 flamer lvt4 cromwell churchill chaffee m41 chiha chinu t28 t34 " +
      "t3485 kv1 su76 pt76 scorpion aml",
  ],
  [[at(0.85, tank)], "firefly comet panther jagdpanther tiger tigerOne pershing centurion amx10"],
  [[at(0.72, tank)], "m48 m60 abrams leopard1 leopard2 challenger t54 t62 t64 t72 t80"],
  [[at(1.15, gun)], "mountain75 howitzer37 pack75 mod56 lightgun"],
  [[gun], "lefh18 gun75Italian pounder25 pounder18 type38 french75 f22 howitzer"],
  [[at(0.78, gun)], "m46 m109 m198 akatsiya spigot"],
  [[cue("rockets", -7)], "m270 grad"],
  [[at(0.8, cue("rockets", -7))], "nebelwerfer"],
  // They do not shoot.
  [[], "emu mules ural"],
]);

/** By aircraft: one that comes past. All helicopters are the loop `heli`. */
export const ENGINES = table<Cue>([
  [
    plane,
    "cr42 bf109 bf109East fw190 hurricane hurricaneEast typhoon buffalo p40 thunderbolt mustang corsair skyraider p12 siskin " +
      "atlas fokker ki43 ki84 a5m i16 polikarpov il2 il10 yak9",
  ],
  // Two engines or more.
  [
    at(0.78, plane),
    "ki21 ki67 b25 blenheim blenheimBare sb2 vildebeest keystone superfortress b17 dakota dakotaEast ju52 hercules",
  ],
  [at(1.12, plane), "pucara"],
  [cue("dive", -9, 2), "stuka stukaEast vengeance"],
  [
    jet,
    "shooting me262 harrier skyhawk dagger mig21 phantom phantomF dragonfly strikeEagle warthog frogfoot corsair2",
  ],
  [at(0.72, jet), "stratofortress greyFortress"],
]);

/** By tank or other vehicle: the loop when it drives. Without a row a tank is one of the Second World War, and anything else
 * a lorry. */
export const DRIVES = table<Bed>([
  ["turbine", "abrams t80"],
  [
    "modern",
    "m48 m60 m41 leopard1 leopard2 challenger t54 t62 t64 t72 pt76 amx10 bradley warrior marder bmp1 bmp2 bmd1 m113 k63 lvtp7",
  ],
  // Its petrol engine came from a car.
  ["tanks", "scorpion"],
  ["hooves", "mules wagon"],
]);
/** Heavy bombers that come in numbers: one loop, and not one after another. */
export const STREAMS = table<Bed>([["drone", "superfortress b17"]]);

/** By man, for those who are none: the loop when they run, and when they stand. */
export const BEASTS: Record<string, { runs: Bed; stands: Bed }> = {
  emu: { runs: "herd", stands: "graze" },
};
