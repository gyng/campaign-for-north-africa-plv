// To another theatre. Its map and its units are built once, when the page loads, so the page loads again.
import { readSave } from "./save.ts";
import type { Save, Skill, Temper } from "./session.ts";
import { seat } from "../net/room.ts";

/** What the page does when it is there: start a war, go on with the saved one, or go into the room it was in. */
export type Trip = {
  scenario: number;
  start?: {
    side: number;
    strict: boolean;
    scenario: number;
    ruleset?: number;
    help?: number;
    seed?: number;
    skill?: Skill;
    temper?: Temper | "any";
  };
  resume?: boolean;
};
const KEY = "africa.trip";

export function travel(trip: Trip) {
  sessionStorage.setItem(KEY, JSON.stringify(trip));
  location.reload();
}
/** The trip this page is on, once. */
export function arrive(): Trip | null {
  const text = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  try {
    return JSON.parse(text ?? "null") as Trip | null;
  } catch {
    return null;
  }
}
/** The campaign whose map to open the page on: where it is going, what a link names, or else where the last war was. */
export const whereTo = (trip: Trip | null, linked: string | null): Pick<Save, "key" | "scenario"> =>
  trip ?? (seat() ? {} : linked !== null ? { key: linked } : (readSave() ?? {}));
