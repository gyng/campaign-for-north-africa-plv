// What plays when, and the mix. The files are in public/sfx, all packed equally loud by tools/sfx.mjs.
import type { SoundName } from "../ui/desk.ts";

/** Takes of one sound, and how loud. */
export type Cue = { files: string[]; gain: number };
/** Decibels, from about -16 LUFS for single sounds and -20 for loops. */
const amp = (db: number) => 10 ** (db / 20);
const cue = (name: string, db: number, takes = 1): Cue => ({
  files: takes > 1 ? Array.from({ length: takes }, (_, i) => `${name}-${i + 1}.webm`) : [`${name}.webm`],
  gain: amp(db),
});

/** Answers to the player, the same wherever the camera is. All the parts of one start together. */
export const DESK: Record<SoundName, Cue[]> = {
  // A counter set down on the map.
  pick: [cue("pick", -7, 3)],
  // A pencil arrow, and the field telephone.
  order: [cue("arrow", -11), cue("order", -4)],
  no: [cue("no", -4)],
  page: [cue("page", -12)],
  done: [cue("done", -5)],
  good: [cue("good", -10)],
  bad: [cue("bad", -9)],
};
/** One of ours has met the enemy: a shell case struck as a gong, heard anywhere, and the first shots where it is. */
export const ALARM = cue("alarm", -8);
export const BURST = cue("burst", -3, 2);
/** Things on the map. They fade with distance from the middle of the view. */
export const MAP: Record<string, Cue> = {
  destroyed: cue("wreck", -4, 2),
  surrendered: cue("halt", -10),
  dumpBlown: cue("blow", -2),
  dumpTaken: cue("dump", -7, 2),
  dumpFounded: cue("dump", -10, 2),
  columnLost: cue("wreck", -7, 2),
  portHit: cue("bombs", -2, 2),
  arrived: cue("arrive", -13),
};
/** One of these for each round of a battle. */
export const FIGHT: Cue[] = [
  cue("gun", -4, 3),
  cue("tank", -7, 3),
  cue("rifles", -9, 3),
  cue("gun", -8, 3),
  cue("bombs", -8, 2),
];
export const PLANE = cue("plane", -11, 2);
export const THUNDER = cue("thunder", -6);
export const SHIPS = cue("horn", -13);

/** Loops that are always running, most of them silent. `audio/sound.ts` sets how loud each is now. */
export const BEDS = {
  wind: cue("wind", -16),
  shore: cue("shore", -13),
  storm: cue("storm", -7),
  rain: cue("rain", -12),
  tanks: cue("engines", -12),
  trucks: cue("trucks", -15),
  battle: cue("battle", -9),
  radio: cue("radio", -19),
};
export type Bed = keyof typeof BEDS;
/** Seconds at both ends of a loop that repeat the other end. The same as in tools/sfx.mjs. */
export const LOOP_PAD = 0.1;
