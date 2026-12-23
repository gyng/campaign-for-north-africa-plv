// The weeks of a war and what history has to say about them. A theatre without weeks of its own just shows dates.
export type Numbering = {
  /** The first day of turn 1. */
  first: string;
  turns: number;
};
const NUMBERINGS: Partial<Record<string, Numbering>> = {
  // The whole game is 111 turns of a week. The race starts on 24 March 1941 with the third stage of turn 26 [61.2],
  // and two stages are 4.7 days, so turn 26 starts on 19 March and turn 1 is 25 weeks before that.
  africa: { first: "1940-09-25", turns: 111 },
};
export type Past = { date: string; text: string; page?: string };
/** `page` is a Wikipedia article, as in wiki.ts. */
/** By theatre. */
export const HISTORY: Partial<Record<string, Past[]>> = {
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
  china: [
    { date: "1938-06-13", text: "Anking falls.", page: "Battle of Wuhan" },
    {
      date: "1938-06-14",
      text: "The Yellow River floods the plain north of here. The Chinese army broke its dikes to stop the Japanese. 30,000 to 89,000 people drown, and with hunger and disease some 400,000 to 500,000 die.",
      page: "1938 Yellow River flood",
    },
    { date: "1938-06-26", text: "The river fort at Matang falls.", page: "Battle of Wuhan" },
    { date: "1938-07-05", text: "Hukow falls.", page: "Battle of Wuhan" },
    {
      date: "1938-07-26",
      text: "Kiukiang falls. Japanese troops kill and rape many of its people.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-07-29",
      text: "Japan and the Soviet Union fight on the border of Korea.",
      page: "Battle of Lake Khasan",
    },
    {
      date: "1938-08-22",
      text: "Japanese troops use poison gas near Juichang. From August to October the order to use it is given 375 times.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-08-27",
      text: "The Japanese 2nd Army sets out from Hofei, north of the mountains.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-09-29",
      text: "The fortress at Tienkiachen falls, after weeks of fighting and more gas.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-09-30",
      text: "Germany gets the Sudetenland at Munich.",
      page: "Munich Agreement",
    },
    {
      date: "1938-10-10",
      text: "China wins at Wankialing. The Japanese 106th Division is surrounded and loses thousands of men.",
      page: "Battle of Wanjialing",
    },
    {
      date: "1938-10-12",
      text: "Sinyang falls, and the railway to the north is cut.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-10-21",
      text: "Canton falls, and with it the railway that fed Wuhan.",
      page: "Canton Operation",
    },
    { date: "1938-10-25", text: "The Chinese army leaves Hankow.", page: "Battle of Wuhan" },
    {
      date: "1938-10-26",
      text: "Japanese troops enter Hankow and Wuchang. The war goes on for seven more years.",
      page: "Battle of Wuhan",
    },
  ],
};
const DAY = 86400000;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

type Span = { from: string; to: string };
export type Week = {
  /** Its first day, counted from the first day of the campaign. Below zero when it began before that. */
  day: number;
  /** Its turn in the whole war, or null without numbers. */
  turn: number | null;
};
/** Every week of a campaign, and how many turns the whole war has. */
export function weeks(theatre: string, { from, to }: Span) {
  const numbers = NUMBERINGS[theatre];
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
export function past(theatre: string, { from, to }: Span) {
  return (HISTORY[theatre] ?? [])
    .filter((p) => p.date >= from && p.date <= to)
    .map((p) => ({ ...p, day: between(from, p.date) }));
}
