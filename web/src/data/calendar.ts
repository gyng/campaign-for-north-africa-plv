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
  // Dates after the Wikipedia articles that each line links to, read in December 2026.
  russia: [
    {
      date: "1941-06-22",
      text: "Germany invades the Soviet Union. Its leaders planned this as a war of annihilation, and millions of civilians and prisoners were murdered or starved in it.",
      page: "Operation Barbarossa",
    },
    {
      date: "1941-06-22",
      text: "German orders for this war, given on 6 June, say that captured political officers are to be shot.",
      page: "Commissar Order",
    },
    {
      date: "1941-06-27",
      text: "In Bialystok, German police murder about 2,000 Jews. They burn some 700 or more alive in the Great Synagogue.",
      page: "Great Synagogue (Białystok)",
    },
    { date: "1941-06-28", text: "German tanks take Minsk.", page: "Battle of Białystok–Minsk" },
    {
      date: "1941-06-29",
      text: "Bombers end the defence of the East Fort at Brest.",
      page: "Defense of Brest Fortress",
    },
    {
      date: "1941-07-03",
      text: "In these days the SS murder 2,000 educated Jews of Minsk. Behind the whole front the Einsatzgruppen shoot Jews, first men and soon women and children.",
      page: "Einsatzgruppen",
    },
    {
      date: "1941-07-06",
      text: "Two Soviet tank corps attack near Lepel, and are broken.",
      page: "Battle of Smolensk (1941)",
    },
    {
      date: "1941-07-09",
      text: "The pockets west of Minsk are gone. The Soviet side has lost over 400,000 men in 18 days.",
      page: "Battle of Białystok–Minsk",
    },
    { date: "1941-07-16", text: "Germans break into Smolensk.", page: "Battle of Smolensk (1941)" },
    {
      date: "1941-07-20",
      text: "The Germans shut the Jews of Minsk into a ghetto. Nearly all of them are murdered in the end.",
      page: "Minsk Ghetto",
    },
    {
      date: "1941-07-22",
      text: "Dmitry Pavlov, who led the Western Front, is shot on Stalin's orders.",
      page: "Dmitry Pavlov (general)",
    },
    {
      date: "1941-08-05",
      text: "The fight in the pocket at Smolensk ends.",
      page: "Battle of Smolensk (1941)",
    },
    {
      date: "1941-08-21",
      text: "Hitler turns Guderian's tanks south towards Kiev. In this game they may go on.",
      page: "Battle of Kiev (1941)",
    },
    { date: "1941-09-06", text: "The Red Army takes Yelnya back.", page: "Yelnya offensive" },
    { date: "1941-09-30", text: "Guderian opens the attack on Moscow.", page: "Battle of Moscow" },
    {
      date: "1941-10-07",
      text: "Four Soviet armies are cut off at Vyazma, and the first snow falls. It melts and turns the roads to mud.",
      page: "Battle of Moscow",
    },
    { date: "1941-10-10", text: "Zhukov takes command before Moscow.", page: "Georgy Zhukov" },
    {
      date: "1941-10-15",
      text: "Soviet prisoners are starving in open camps. From October to January, 300,000 to 500,000 die each month in German hands. By the end of the war it is about three million.",
      page: "German atrocities committed against Soviet prisoners of war",
    },
    { date: "1941-10-18", text: "Mozhaisk falls.", page: "Battle of Moscow" },
    {
      date: "1941-11-07",
      text: "In Minsk the Germans murder at least 12,000 Jews of the ghetto.",
      page: "Minsk Ghetto",
    },
    {
      date: "1941-11-07",
      text: "Soldiers parade on Red Square, and march on to the front.",
      page: "1941 October Revolution Parade",
    },
    {
      date: "1941-11-15",
      text: "The ground is frozen, and the Germans attack again.",
      page: "Battle of Moscow",
    },
    { date: "1941-11-23", text: "Klin falls.", page: "Battle of Moscow" },
    {
      date: "1941-11-27",
      text: "German tanks cross the Moscow-Volga Canal, about 35 km from the Kremlin.",
      page: "Battle of Moscow",
    },
    {
      date: "1941-12-05",
      text: "The Red Army goes over to the attack, in great cold.",
      page: "Battle of Moscow",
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
