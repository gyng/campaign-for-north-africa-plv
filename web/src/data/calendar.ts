// The weeks of a war and what history has to say about them. A theatre without weeks of its own just shows dates.
export type Numbering = {
  /** The first day of turn 1. */
  first: string;
  turns: number;
};
type Theatre = "africa";
/** By campaign. One that is not here has no numbers and no history. */
const THEATRES: Record<string, Theatre> = {
  race: "africa",
  compass: "africa",
  crusader: "africa",
  gazala: "africa",
  alamein: "africa",
  mechili: "africa",
  passes: "africa",
  derna: "africa",
};
const NUMBERINGS: Partial<Record<Theatre, Numbering>> = {
  // The whole game is 111 turns of a week. The race starts on 24 March 1941 with the third stage of turn 26 [61.2],
  // and two stages are 4.7 days, so turn 26 starts on 19 March and turn 1 is 25 weeks before that.
  africa: { first: "1940-09-25", turns: 111 },
};
export type Past = { date: string; text: string; page?: string };
/** `page` is a Wikipedia article, as in wiki.ts. */
export const HISTORY: Record<Theatre, Past[]> = {
  africa: [
    {
      date: "1940-12-09",
      text: "The British attack the camps round Sidi Barrani.",
      page: "Operation Compass",
    },
    { date: "1941-01-05", text: "Bardia falls to the Australians.", page: "Battle of Bardia" },
    { date: "1941-01-22", text: "Tobruk falls.", page: "British capture of Tobruk" },
    { date: "1941-02-07", text: "The Italian Tenth Army surrenders.", page: "Battle of Beda Fomm" },
    { date: "1941-03-24", text: "Rommel takes El Agheila.", page: "Operation Sonnenblume" },
    { date: "1941-04-06", text: "Germany invades Greece and Yugoslavia.", page: "Battle of Greece" },
    { date: "1941-04-08", text: "Mechili surrenders to the Axis.", page: "Operation Sonnenblume" },
    { date: "1941-04-10", text: "The siege of Tobruk begins.", page: "Siege of Tobruk" },
    { date: "1941-05-15", text: "A short British attack at the frontier.", page: "Operation Brevity" },
    { date: "1941-05-20", text: "German paratroops land on Crete.", page: "Battle of Crete" },
    { date: "1941-06-15", text: "The British try to relieve Tobruk, and fail.", page: "Operation Battleaxe" },
    { date: "1941-06-22", text: "Germany invades the Soviet Union.", page: "Operation Barbarossa" },
    { date: "1941-11-18", text: "Eighth Army crosses the frontier.", page: "Operation Crusader" },
    { date: "1941-12-07", text: "Japan attacks Pearl Harbor.", page: "Attack on Pearl Harbor" },
    { date: "1942-01-02", text: "Bardia surrenders to the South Africans.", page: "Operation Crusader" },
    { date: "1942-05-26", text: "Rommel drives round the Gazala line.", page: "Battle of Gazala" },
    { date: "1942-06-10", text: "The Free French leave Bir Hakeim.", page: "Battle of Bir Hakeim" },
    { date: "1942-06-21", text: "Tobruk falls to the Axis.", page: "Axis capture of Tobruk" },
    { date: "1942-07-01", text: "The Axis is stopped at El Alamein.", page: "First Battle of El Alamein" },
    { date: "1942-10-23", text: "Eighth Army attacks at El Alamein.", page: "Second Battle of El Alamein" },
    { date: "1942-11-08", text: "The Allies land in Morocco and Algeria.", page: "Operation Torch" },
    { date: "1942-11-13", text: "Eighth Army is back in Tobruk." },
  ],
};
const DAY = 86400000;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export type Week = {
  /** Its first day, counted from the first day of the campaign. Below zero when it began before that. */
  day: number;
  /** Its turn in the whole war, or null without numbers. */
  turn: number | null;
};
/** Every week of a campaign, and how many turns the whole war has. */
export function weeks({ key, from, to }: { key: string; from: string; to: string }) {
  const theatre = THEATRES[key];
  const numbers = theatre && NUMBERINGS[theatre];
  const since = numbers ? between(numbers.first, from) : 0;
  const start = numbers ? -(((since % 7) + 7) % 7) : 0;
  const list: Week[] = [];
  for (let day = start; day <= between(from, to); day += 7) {
    const turn = numbers ? (since + day) / 7 + 1 : 0;
    list.push({ day, turn: numbers && turn > 0 && turn <= numbers.turns ? turn : null });
  }
  return { list, turns: numbers?.turns ?? 0, last: between(from, to) };
}
/** What happened in the real war during a campaign, by day from its start. */
export function past({ key, from, to }: { key: string; from: string; to: string }) {
  const theatre = THEATRES[key];
  if (!theatre) return [];
  return HISTORY[theatre]
    .filter((p) => p.date >= from && p.date <= to)
    .map((p) => ({ ...p, day: between(from, p.date) }));
}
