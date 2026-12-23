// The war in progress, kept in the browser as its seed and orders.
import type { Save } from "./session.ts";

const KEY = "africa.save.1";
const LOG = "africa.log.1";

/** A browser that has no room left must not stop the war. The last save that fitted stays. */
function keep(key: string, what: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(what));
  } catch (e) {
    console.warn("The war could not be saved.", e);
  }
}
export function writeSave(save: Save) {
  keep(KEY, save);
}
/** Where the whole desert war came in among the campaigns. Those after it moved one place on. */
const ADDED = 9;
export function readSave(): Save | null {
  try {
    const save = JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null;
    // A save from before that names no campaign, only its place.
    if (save && !save.key && (save.scenario ?? 0) >= ADDED) save.scenario = (save.scenario ?? 0) + 1;
    return save;
  } catch {
    return null;
  }
}
/** What has happened so far, which a replay does not tell again. */
export function writeLog(log: unknown) {
  keep(LOG, log);
}
export function readLog<T>(): T | null {
  try {
    return JSON.parse(localStorage.getItem(LOG) ?? "null") as T | null;
  } catch {
    return null;
  }
}
export function clearSave() {
  localStorage.removeItem(LOG);
  localStorage.removeItem(KEY);
}
