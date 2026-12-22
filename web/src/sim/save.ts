// The war in progress, kept in the browser as its seed and orders.
import type { Save } from "./session.ts";

const KEY = "africa.save.1";
const LOG = "africa.log.1";

export function writeSave(save: Save) {
  localStorage.setItem(KEY, JSON.stringify(save));
}
export function readSave(): Save | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "null") as Save | null;
  } catch {
    return null;
  }
}
/** What has happened so far, which a replay does not tell again. */
export function writeLog(log: unknown) {
  localStorage.setItem(LOG, JSON.stringify(log));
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
