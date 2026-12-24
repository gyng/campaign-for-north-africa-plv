// The photographs of the last few wars, kept in the browser. If it has no room or no such store, they last as long as
// the page is open.
import type { Facts } from "./album.ts";

type Row = { war: string; facts: Facts; blob: Blob };
/** Wars that keep their pictures. The saved war stays when you play another one in between. */
const WARS = 3;
const [NAME, ROWS, SEEN] = ["africa.prints", "prints", "wars"];

const done = <T>(r: IDBRequest<T>) =>
  new Promise<T>((yes, no) => {
    r.onsuccess = () => yes(r.result);
    r.onerror = () => no(r.error ?? new Error("the store refused"));
  });
let base: Promise<IDBDatabase> | null = null;
const open = () =>
  (base ??= new Promise((yes, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore(ROWS, { autoIncrement: true }).createIndex("war", "war");
      r.result.createObjectStore(SEEN);
    };
    r.onsuccess = () => yes(r.result);
    r.onerror = () => no(r.error ?? new Error("no store"));
  }));
const store = async (name: string) => (await open()).transaction(name, "readwrite").objectStore(name);
/** A picture that cannot be kept must not stop the war. */
async function quietly<T>(work: () => Promise<T>, instead: T) {
  try {
    return await work();
  } catch (e) {
    console.warn("The pictures could not be kept.", e);
    return instead;
  }
}

export const keepPrint = (war: string, facts: Facts, blob: Blob) =>
  quietly(async () => Number(await done((await store(ROWS)).add({ war, facts, blob } satisfies Row))), 0);
export const dropPrint = (key: number) =>
  quietly(async () => void (await done((await store(ROWS)).delete(key))), undefined);

/** The pictures of a war, the oldest first. Wars that nobody has played for long lose theirs. */
export const printsOf = (war: string) =>
  quietly(async () => {
    const seen = await store(SEEN);
    seen.put(Date.now(), war);
    const [names, times] = await Promise.all([done(seen.getAllKeys()), done(seen.getAll())]);
    const old = names
      .map((name, i) => ({ name: String(name), at: Number(times[i]) }))
      .toSorted((a, b) => b.at - a.at)
      .slice(WARS);
    for (const { name } of old) {
      const rows = await store(ROWS);
      for (const key of await done(rows.index("war").getAllKeys(name))) rows.delete(key);
      (await store(SEEN)).delete(name);
    }
    const mine = (await store(ROWS)).index("war");
    const [keys, rows] = await Promise.all([done(mine.getAllKeys(war)), done(mine.getAll(war))]);
    return (rows as Row[]).map((row, i) => ({ key: Number(keys[i]), ...row }));
  }, []);
