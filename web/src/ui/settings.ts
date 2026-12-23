// What the player chose, kept in the browser.
import type { Skill, Temper } from "../sim/session.ts";

export const PIECES = ["models", "counters", "both"] as const;
export type Pieces = (typeof PIECES)[number];
export const SIGNS = ["nato", "period", "german", "british", "japanese", "american", "soviet"] as const;
export const MAPS = ["land", "both", "paper"] as const;
export type Signs = (typeof SIGNS)[number];
export type Settings = {
  /** The computer's generals in the next war. */
  skill: Skill;
  temper: Temper | "any";
  /** What stands for a unit on the map. */
  pieces: Pieces;
  /** How the last war was started: 0 can be paused and 1 cannot, and a row of the rulesets. */
  clock: 0 | 1;
  ruleset: number;
  /** The signs on counters: NATO's, or those that each army used in the war. */
  signs: Signs;
  /** 0 to 1. */
  volume: number;
  /** Units answer, and shout in a fight, with subtitles. */
  voices: boolean;
  /** Stops the clock while the page is not in front. */
  away: boolean;
  /** Stops the clock on bad news. */
  wary: boolean;
  /** Your staff speak up, above the to-do list. */
  advice: boolean;
  /** Cohesion and supply above each unit. */
  info: boolean;
  /** A attacks, S halts and D holds, as in other real-time games. The arrows and the screen's edge move the map. */
  classic: boolean;
  /** The map moves when the mouse is at the edge of the screen. */
  edge: boolean;
  /** Our own pointers in place of the system's. */
  pointers: boolean;
  weather: boolean;
  /** The land, the printed map laid over it, or the paper alone. */
  map: (typeof MAPS)[number];
  /** Whether the light changes through the day. */
  day: boolean;
  /** Draws at the screen's full resolution. */
  sharp: boolean;
  shadows: boolean;
};
const KEY = "africa.settings";
const FIRST: Settings = {
  skill: "normal",
  temper: "any",
  pieces: "both",
  clock: 0,
  ruleset: 0,
  signs: "nato",
  volume: 0.8,
  voices: true,
  away: true,
  wary: false,
  advice: true,
  info: true,
  classic: false,
  edge: false,
  pointers: true,
  weather: true,
  map: "both",
  day: true,
  sharp: true,
  shadows: true,
};

export function readSettings(): Settings {
  try {
    return { ...FIRST, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return FIRST;
  }
}
export function writeSettings(s: Settings) {
  localStorage.setItem(KEY, JSON.stringify(s));
}
