// The weeks of a war and what history has to say about them. A theatre without weeks of its own just shows dates.
import { DAYS_PAST } from "./made/history.ts";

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
export const HISTORY: Partial<Record<string, Past[]>> = DAYS_PAST;
const DAY = 86400000;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

type Span = { from: string; to: string };
export type Week = {
  /** Its first day, counted from the first day of the campaign. Below zero when it began before that. */
  day: number;
  /** Its turn in the whole war, or null without numbers. */
  turn: number | null;
  /** The days in it, or the first days of the months in it. */
  cells: number[];
  /** The first day that is no longer in it. */
  end: number;
};
/** From this many days on, a calendar has a row for a quarter and a cell for a month. */
const LONG = 2000;
/** Every week of a campaign, or every quarter of a very long one, and how many turns the whole war has. */
export function weeks(theatre: string, { from, to }: Span) {
  if (between(from, to) > LONG) {
    const quarters: Week[] = [];
    const [y, m] = from.split("-").map(Number);
    const month = (n: number) => Math.round((Date.UTC(y, m - 1 + n, 1) - Date.parse(from)) / DAY);
    for (let n = -((m - 1) % 3); month(n) <= between(from, to); n += 3)
      quarters.push({
        day: month(n),
        turn: null,
        cells: [month(n), month(n + 1), month(n + 2)],
        end: month(n + 3),
      });
    return { list: quarters, turns: 0, last: between(from, to) };
  }
  const numbers = NUMBERINGS[theatre];
  const since = numbers ? between(numbers.first, from) : 0;
  const start = numbers ? -(((since % 7) + 7) % 7) : 0;
  const list: Week[] = [];
  for (let day = start; day <= between(from, to); day += 7) {
    const turn = numbers ? (since + day) / 7 + 1 : 0;
    list.push({
      day,
      turn: numbers && turn > 0 && turn <= numbers.turns ? turn : null,
      cells: Array.from({ length: 7 }, (_, k) => day + k),
      end: day + 7,
    });
  }
  return { list, turns: numbers?.turns ?? 0, last: between(from, to) };
}
/** What happened in the real war during a campaign, by day from its start. */
export function past(theatre: string, { from, to }: Span) {
  return (HISTORY[theatre] ?? [])
    .filter((p) => p.date >= from && p.date <= to)
    .map((p) => ({ ...p, day: between(from, p.date) }));
}
