// A newspaper for each week of a war, or for each day of a short one, made from the log. The facts are the log's, the tone is that of the paper.
import { OWN_PAPERS } from "./made/paper.ts";
import type { Abroad, NewsKind, Press, Tone } from "../lang/press/press.ts";
import type { Session } from "../sim/session.ts";
import { past } from "./calendar.ts";
import type { Entry } from "./log.ts";
import { DAYS, SKIES, dayOf, fullName, nearest, periodDays, seasonal, sideName } from "./words.ts";
import type { Words } from "./tongues.ts";
import type { World } from "./world.ts";
import { WILD_ADDS, WILD_HEADS, WILD_MAP, WILD_SUMS, harvest, interrupted, isWild } from "./wild.ts";

/** From the war itself, with its `entry`, or real news of those days from elsewhere, with its `page`. */
/** `line` is the dateline: where and when. `plain`: the English of a piece in another language. */
export type Story = {
  key: string;
  head: string;
  text: string;
  line: string;
  entry?: Entry;
  page?: string;
  plain?: string;
};
export type Issue = {
  number: number;
  /** Its first day and its last, counted from the start of the war. */
  days: [number, number];
  /** The week is not over yet. */
  early: boolean;
  lead: Story | null;
  stories: Story[];
  briefs: { text: string; plain?: string }[];
  sums: [name: string, count: number][];
  history: { day: number; text: string; page?: string; plain?: string }[];
  weather: string;
};
/** How a page is set. Each goes by front pages of its country from those years. */
export type Style = "british" | "italian" | "german" | "japanese" | "chinese" | "american" | "soviet";
type Masthead = {
  style: Style;
  name: string;
  /** The name in English, where the masthead is not. */
  english?: string;
  motto: Words;
  price: Words;
  /** Over the lead, as that country's papers announce a communiqué. */
  over: Words;
  /** Without jokes, adverts and small notices. */
  sober?: boolean;
};

/** One that a country has for a side, in place of the one of its flag. */
export type Paper = Masthead & { side: number };

/** By flag. All of the names are made up. */
const PAPERS: Record<string, Masthead> = {
  axis: {
    style: "german",
    name: "Der Meldefahrer",
    english: "The Dispatch Rider",
    motto: ["Feldzeitung für die Truppe", "Field newspaper for the troops"],
    price: ["Kostenlos an die Truppe", "Free to the troops"],
    over: ["Das Oberkommando gibt bekannt", "The High Command announces"],
  },
  commonwealth: {
    style: "british",
    name: "The Daily Brew",
    motto: "Printed when there is water for tea",
    price: "One penny",
    over: "Official communiqué",
  },
  japanese: {
    style: "japanese",
    name: "前線新報",
    english: "Front Line News",
    motto: ["外地將兵のために", "For the troops overseas"],
    price: ["定價二錢", "Price two sen"],
    over: ["大本營發表", "Imperial Headquarters announces"],
  },
  chinese: {
    style: "chinese",
    name: "江岸新報",
    english: "Riverbank News",
    motto: ["兩岸消息", "News from both banks"],
    price: ["零售三分", "Three cents"],
    over: ["前線電訊", "Telegram from the front"],
  },
  american: {
    style: "american",
    name: "The Foxhole Courier",
    motto: "All the news that keeps dry",
    price: "Free to the troops",
    over: "Bulletin",
  },
  soviet: {
    style: "soviet",
    name: "Фронтовая весть",
    english: "Word from the Front",
    motto: ["Из рук в руки", "From hand to hand"],
    price: ["Цена 15 коп.", "Price 15 kopecks"],
    over: ["От Советского Информбюро", "From the Soviet Information Bureau"],
  },
  // Many who lived through this war are still alive, so these two only report.
  northkorean: {
    style: "british",
    name: "The Front Bulletin",
    motto: "News of the war",
    price: "Free to the troops",
    over: "Report from the front",
    sober: true,
  },
  unitednations: {
    style: "american",
    name: "The Pusan Dispatch",
    motto: "News of the war",
    price: "Free to the troops",
    over: "Bulletin",
    sober: true,
  },
  northvietnamese: {
    style: "british",
    name: "News from the Fronts",
    motto: "News of the war",
    price: "Free to the troops",
    over: "Report from the front",
    sober: true,
  },
  southvietnamese: {
    style: "american",
    name: "The Saigon Daily Report",
    motto: "News of the war",
    price: "Twenty piastres",
    over: "Bulletin",
    sober: true,
  },
};
const NEUTRAL: Masthead = {
  style: "british",
  name: "The Neutral Observer",
  motto: "We only watch",
  price: "Two francs",
  over: "From both sides of the front",
};
export function masthead(s: Session): Masthead {
  if (s.watching) return NEUTRAL;
  const own = OWN_PAPERS[s.theatre.key]?.find((p) => p.side === s.side);
  return own ?? PAPERS[s.theatre.flags[s.side]] ?? NEUTRAL;
}

/** How much a kind of news matters. */
const WEIGHTS: Record<NewsKind, number> = {
  town: 10,
  surrendered: 9,
  destroyed: 8,
  raid: 6,
  dumpTaken: 5,
  fleet: 5,
  freed: 5,
  arrived: 4,
  mines: 4,
  portHit: 4,
  retreat: 3,
  rearmed: 3,
  fight: 3,
};
const kindOf = (e: Entry) => {
  const kind = e.fight ? "fight" : (e.type ?? "");
  return kind in WEIGHTS ? (kind as NewsKind) : null;
};
/** What each kind is called when it is good, bad, or neither. */
const HEADS: Press["heads"] = {
  town: {
    good: [(p) => `${p} is ours`, (p) => `${p} taken`, (p) => `Our troops enter ${p}`],
    bad: [(p) => `${p} given up`, (p) => `Our troops leave ${p}`, (p) => `The enemy in ${p}`],
    plain: [(p) => `${p} changes hands`],
  },
  surrendered: {
    good: [(p) => `Enemy lays down arms near ${p}`],
    bad: [(_, w) => `No word from ${w}`],
    plain: [(p) => `Surrender near ${p}`],
  },
  destroyed: {
    good: [(p) => `Enemy force destroyed near ${p}`],
    bad: [(_, w) => `Heavy loss: ${w}`],
    plain: [(p) => `A force is destroyed near ${p}`],
  },
  raid: {
    good: [(p) => `Raiders strike near ${p}`],
    bad: [(p) => `Fires near ${p}`],
  },
  dumpTaken: {
    good: [(p) => `Enemy stores captured near ${p}`],
    bad: [(p) => `Stores lost near ${p}`],
  },
  fleet: {
    good: [(p) => `Our naval guns open on ${p}`],
    bad: [(p) => `${p} shelled by warships`],
  },
  freed: { good: [(p) => `Prisoners walk free near ${p}`], bad: [(p) => `Escape near ${p}`] },
  arrived: {
    good: [(_, w) => `${w} joins the front`],
    plain: [(_, w) => `${w} arrives`],
  },
  mines: { good: [(p) => `Mines stop the enemy near ${p}`], bad: [(p) => `Mines near ${p}`] },
  portHit: { good: [(p) => `Bombs on ${p}`], bad: [(p) => `${p} bombed`] },
  retreat: { good: [(p) => `Enemy falls back near ${p}`], bad: [(p) => `Line moved near ${p}`] },
  rearmed: { good: [(_, w) => `New tanks for ${w}`], plain: [(_, w) => `New tanks for ${w}`] },
  fight: { plain: [(p) => `Fighting near ${p}`, (p) => `The battle near ${p}`] },
};
/** What an army paper adds to good news and to bad. */
const ADDS: Press["adds"] = {
  good: [
    "Headquarters is pleased, and says so in one line.",
    "The men ask for hot food and get a telegram.",
    "Our correspondent was not allowed any nearer.",
  ],
  bad: [
    "The move was made in good order, says headquarters.",
    "Headquarters calls it a shorter line.",
    "Our correspondent has been asked to leave out the rest.",
  ],
};

/** In a war against animals both papers have headlines of their own. */
const wildSide = (s: Session) => (isWild(s) && !s.watching ? (s.side === 1 ? 1 : 0) : null);
const ofSide = <T>(all: readonly [T, T], s: Session): T | undefined => {
  const side = wildSide(s);
  return side === null ? undefined : all[side];
};
const headsOf = (s: Session, press: Press) =>
  ({ ...press.heads, ...ofSide(WILD_HEADS, s) }) as Press["heads"];
const addsOf = (s: Session, press: Press) => ofSide(WILD_ADDS, s) ?? press.adds;
export const mapLine = (s: Session, press: Press, near: string) => (ofSide(WILD_MAP, s) ?? press.map)(near);

/** A text without the marks that stand for units. */
export const plain = (s: Session, text: string) =>
  text.replace(/\{(\d+)\}/g, (_, id) => fullName(s, Number(id)));
/** The log talks to the player. The paper talks about the army. */
const told = (s: Session, text: string) =>
  plain(s, text)
    .replaceAll(" An enemy", " an enemy")
    .replace(/^You take /, "Our troops have taken ")
    .replace(/^You lose the dump/, "We have lost the dump")
    .replace(/^You lose /, "Our troops have left ")
    .replace(/^You capture /, "We have captured ");

const short = (s: Session, press: Press, day: number) =>
  press.day(new Date(Date.parse(s.scene.from) + Math.floor(day) * 86400000));

/** Stages in one issue. */
export const perIssue = () => Math.max(1, Math.round(periodDays() / DAYS));
/** The first and last day of an issue, counted from the start of the war. */
export const daysOf = (number: number): Issue["days"] => {
  const per = perIssue();
  return [Math.round(number * per * DAYS), Math.round((number + 1) * per * DAYS) - 1];
};
const WEEK = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
/** The days that an issue tells of, for the reader of the game and not of the paper: "8 – 14 Oct 1940". */
export function weekOf(s: Session, number: number) {
  const [from, to] = daysOf(number).map((d) => Date.parse(s.scene.from) + d * 86400000);
  return WEEK.formatRange(from, to);
}
export const latest = (s: Session) => Math.floor(s.hud.stage / perIssue());

const amount = (n: number) => ["", "one", "two", "three", "four", "five", "six"][n] ?? `${n}`;
/** When the paper prints a photograph of the map at headquarters: one week in four large, one week in four small. */
export const mapWeek = (week: number) => ({ 0: "small", 2: "large" })[week % 4];
export const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
const hurtBy = (v: number) => (v < 1 ? "hardly a man" : `${v}%`);
export const ENGLISH: Press = {
  heads: HEADS,
  tells: {},
  adds: ADDS,
  town: (name) => name,
  unit: (name) => name,
  crew: (names, more) => (more ? `${names.join(", ")} and ${amount(more)} more` : names.join(" and ")),
  battle: (a, b, [x, y], long) =>
    `${capital(a)} attacked ${b.replace(/^An /, "an ")}. The attackers lost ${hurtBy(x)} ${["after a short fight", "after hard fighting", "after long fighting"][long]}, the defenders ${hurtBy(y)}.`,
  day: (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }),
  sums: {
    taken: "Towns taken",
    lost: "Towns lost",
    theirs: "Enemy units gone",
    ours: "Our units gone",
    towns: "Towns that changed hands",
    units: "Units lost by both sides",
    fights: "Fights",
  },
  skies: ["Fair, says the man who is not walking.", "", "", ""],
  map: (p) => `The front near ${p}. The enemy holds the shaded ground.`,
  photo: (p, by, who) =>
    `${who ? `${who}, near` : "Near"} ${p}. ${{ reader: "Photograph by a reader.", air: "Photograph from the air.", map: "The map at headquarters.", ground: "Photograph by our own man." }[by]}`,
  early: "early edition",
  foot: "What comes from abroad really happened in those days.",
};
/** The other languages come with the first paper that wants them. */
const PRESSES: Partial<Record<Style, () => Promise<Press>>> = {
  italian: () => both(import("../lang/press/it.ts"), import("../lang/world/it.ts")),
  german: () => both(import("../lang/press/de.ts"), import("../lang/world/de.ts")),
  soviet: () => both(import("../lang/press/ru.ts"), import("../lang/world/ru.ts")),
  japanese: () => both(import("../lang/press/ja.ts"), import("../lang/world/ja.ts")),
  chinese: () => both(import("../lang/press/zh.ts"), import("../lang/world/zh.ts")),
};
async function both(press: Promise<{ default: Press }>, world: Promise<{ default: Abroad }>): Promise<Press> {
  const [p, w] = await Promise.all([press, world]);
  return { ...p.default, abroad: w.default };
}
export const pressOf = async (style: Style) => (await PRESSES[style]?.()) ?? ENGLISH;

/** How long a fight of so many rounds was: 0 to 2. */
const lengthOf = (rounds: number) => (rounds > 6 ? 2 : rounds > 2 ? 1 : 0);
function crew(s: Session, press: Press, ids: number[]) {
  const names = (ids.length ? ids : [-1]).map((id) => press.unit(fullName(s, id)));
  return names.length < 3 ? press.crew(names, 0) : press.crew(names.slice(0, 2), names.length - 2);
}
const pick = <T>(all: Partial<Record<Tone, T[]>>, { tone, id }: Entry) => {
  const list = all[tone] ?? all.plain ?? all.good;
  return list?.[id % list.length];
};
/** The unit that an entry of the log is about. */
const whoIn = (s: Session, e: Entry) => {
  const id = /\{(\d+)\}/.exec(e.text)?.[1];
  return id ? fullName(s, Number(id)) : "a division";
};
/** What the paper says of an entry of the log. */
function tell(s: Session, press: Press, e: Entry) {
  if (e.fight && isWild(s))
    return wildSide(s) === 1 ? interrupted(nearest(s, e).name, e.fight.hurt[1]) : told(s, e.text);
  if (e.fight) {
    const { from, to, rounds, hurt } = e.fight;
    const lost: [number, number] = [Math.round(hurt[0]), Math.round(hurt[1])];
    return press.battle(crew(s, press, from), crew(s, press, to), lost, lengthOf(rounds));
  }
  const kind = kindOf(e);
  const line = kind && press.tells[kind] && pick(press.tells[kind], e);
  return line ? line(press.town(nearest(s, e).name), press.unit(whoIn(s, e))) : told(s, e.text);
}

function story(s: Session, press: Press, entry: Entry): Story | null {
  const kind = kindOf(entry);
  // What a campaign has happen is only written in English, so only a paper in English has it.
  const own = press === ENGLISH && entry.head;
  const head = own ? () => own : kind && pick(headsOf(s, press)[kind], entry);
  if (!head) return null;
  const place = press.town(nearest(s, entry).name);
  const adds = s.watching || masthead(s).sober ? undefined : addsOf(s, press)[entry.tone];
  const more = adds ? ` ${adds[entry.id % adds.length]}` : "";
  const day = short(s, press, dayOf(entry.stage, entry.part));
  const plain = press === ENGLISH ? null : story(s, ENGLISH, entry);
  return {
    key: `e${entry.id}`,
    entry,
    head: head(place, press.unit(whoIn(s, entry))),
    // What a campaign has happen nowhere on the map has no place in the paper either.
    line: entry.at || !own ? `${place.toUpperCase()}, ${day}` : day,
    text: tell(s, press, entry) + more,
    plain: plain ? `${plain.head}. ${plain.text}` : undefined,
  };
}
/** How far up the page an entry belongs. */
function weigh(s: Session, e: Entry) {
  const kind = kindOf(e);
  // A city comes before a crossroads.
  const size = kind === "town" ? nearest(s, e).size / 2 : 0;
  const weight = (kind ? WEIGHTS[kind] : e.head ? 8 : 0) + size;
  // A long and bloody fight is front page news.
  return e.fight
    ? weight + Math.min(e.fight.rounds / 3 + (e.fight.hurt[0] + e.fight.hurt[1]) / 30, 6)
    : weight;
}

/** The real news of those years. It is long, so it is fetched with the first paper. */
let news: World[] = [];
export async function fetchNews() {
  if (!news.length) news = (await import("./world.ts")).WORLD;
}
/** Real news from elsewhere, that of the week first. Older news fills the page, but nothing is printed twice. */
const LATE = 30;
/** How many old items an issue may take, so that some are left for the next. */
const SPARE = 5;
function abroad(s: Session, press: Press, [from, to]: Issue["days"], printed: Set<string>): Story[] {
  // An emu does not read about abroad.
  if (wildSide(s) === 1) return [];
  const start = Date.parse(s.scene.from);
  const dated = news
    .filter((w) => w.theatre !== s.theatre.key)
    .map((w) => ({
      w,
      key: `${w.date} ${w.head}`,
      day: Math.round((Date.parse(w.date) - start) / 86400000),
    }));
  const fresh = dated.filter(({ day }) => day >= from && day <= to);
  const old = dated
    .filter(({ day, key }) => day < from && day >= from - LATE && !printed.has(key))
    .toReversed()
    .slice(0, SPARE);
  return [...fresh, ...old].map(({ w, key, day }) => {
    const [head, text] = press.abroad?.[key] ?? [];
    const own = head && text;
    return {
      key,
      head: own ? head : w.head,
      line: short(s, own ? press : ENGLISH, day),
      text: own ? text : w.text,
      page: w.page,
      plain: own ? `${w.head}. ${w.text}` : undefined,
    };
  });
}

/** The log has the weather as text. "A heatwave." stands for the hot sky. */
const skyOf = (press: Pick<Press, "skies">, text: string) =>
  press.skies[SKIES.findIndex((name, i) => (i === 1 ? text === "A heatwave." : text.startsWith(name)))] ||
  text;

/** The sky in a sober paper: a hot one is "A heatwave." in the log. */
function plainSky(press: Press, text: string) {
  const name = text === "A heatwave." ? "Hot" : text.replace(/ in .*|\.$/g, "");
  return press.plainly?.[name] ?? (name === "Clear" ? "Fair weather." : text);
}

/** Hexes round the main event. */
const AROUND = 5;
/** How many stories stand under the lead. */
const FULL = 11;

/** The stories of an issue out of the war itself, the most important first. */
function ranking(s: Session, entries: Entry[], number: number, press: Press) {
  const per = perIssue();
  const [from, to] = [number * per, (number + 1) * per];
  const week = entries.filter((e) => e.stage >= from && e.stage < to);
  let ranked = week
    .toSorted((a, b) => weigh(s, b) - weigh(s, a) || b.id - a.id)
    .flatMap((e) => story(s, press, e) ?? [])
    // The same place makes the page only once with each kind of news.
    .filter((t, i, all) => all.findIndex((o) => o.head === t.head) === i);
  // The lead also tells what else happened there.
  const [first] = ranked;
  if (first?.entry?.at) {
    const { entry } = first;
    const close = ranked
      .filter((t) => t.entry && t !== first && Math.hypot(t.entry.x - entry.x, t.entry.z - entry.z) < AROUND)
      .slice(0, 3);
    const also = (of: Press) => close.map((t) => ` ${t.entry ? tell(s, of, t.entry) : ""}`).join("");
    first.text += also(press);
    if (first.plain) first.plain += also(ENGLISH);
    // What it has told is not told again.
    ranked = ranked.filter((t) => !close.includes(t));
  }
  return { week, ranked };
}
/** What an issue prints from abroad. Four items always have their place. The rest only fills the page. */
function foreign(s: Session, entries: Entry[], number: number, press: Press, own: number) {
  const printed = new Set<string>();
  const take = (n: number, stories: number) => {
    const all = abroad(s, press, daysOf(n), printed);
    const room = Math.max(FULL + 4 - stories, 4);
    // A season has more news than room for it, so that of its first days would push out the rest.
    if (!seasonal() || all.length <= room) return all.slice(0, room);
    return Array.from({ length: room }, (_, i) => all[Math.floor((i * all.length) / room)]);
  };
  for (let n = 0; n < number; n++) {
    const { ranked } = ranking(s, entries, n, press);
    for (const { key } of take(n, Math.min(ranked.length, FULL - 1))) printed.add(key);
  }
  return take(number, own);
}

/** What the paper of the emus always has. */
const wheat = (s: Session, press: Press, number: number): Story => ({
  key: `wheat${number}`,
  head: "Wheat",
  text:
    number === latest(s)
      ? `There is wheat. Of every hundred stalks that stood on the first day, ${Math.round(harvest(s) * 100)} are left. They are being seen to.`
      : "There was wheat. Everybody had some.",
  line: short(s, press, daysOf(number)[0]),
});

export function issue(s: Session, entries: Entry[], number: number, press = ENGLISH): Issue {
  const per = perIssue();
  const to = (number + 1) * per;
  const { week, ranked } = ranking(s, entries, number, press);
  const days = daysOf(number);
  const own = ranked.slice(0, FULL - 1);
  if (wildSide(s) === 1) own.push(wheat(s, press, number));
  const [lead = null, ...rest] = [...own, ...foreign(s, entries, number, press, own.length)];
  const count = (type: string, tone?: Tone) =>
    week.filter((e) => e.type === type && (!tone || e.tone === tone)).length;
  const sums: Issue["sums"] = s.watching
    ? [
        [press.sums.towns, count("town")],
        [press.sums.units, count("destroyed") + count("surrendered")],
      ]
    : [
        [press.sums.taken, count("town", "good")],
        [press.sums.lost, count("town", "bad")],
        [press.sums.theirs, count("destroyed", "good") + count("surrendered", "good")],
        [press.sums.ours, count("destroyed", "bad") + count("surrendered", "bad")],
      ];
  const [bare, gone, fired] = ofSide(WILD_SUMS, s) ?? WILD_SUMS[0];
  const wildSums: Issue["sums"] = [
    [bare, count("town")],
    [gone, count("quit")],
    [fired, week.reduce((sum, e) => sum + (e.fight?.rounds ?? 0), 0)],
  ];
  const sky = week.findLast((e) => e.type === "weather");
  const now = sky ? told(s, sky.text) : SKIES[0];
  return {
    number,
    days,
    early: s.hud.stage < to && !s.over,
    lead,
    stories: rest,
    briefs: ranked
      .slice(FULL - 1)
      .filter((t) => !t.entry?.fight)
      .filter((t, i, all) => all.findIndex((o) => o.text === t.text) === i)
      .slice(0, 5)
      .map(({ text, plain }) => ({ text, plain })),
    sums:
      wildSide(s) !== null ? wildSums : [...sums, [press.sums.fights, week.filter((e) => e.fight).length]],
    history: (wildSide(s) === 1 ? [] : past(s.theatre.key, s.scene))
      .filter((h) => h.day >= days[0] && h.day <= days[1])
      .map(({ day, date, text, page }) => {
        const [own] = press.abroad?.[`${date} ${text}`] ?? [];
        return { day, page, text: own ?? text, plain: own && text };
      }),
    weather: masthead(s).sober ? plainSky(press, now) : skyOf(press, now),
  };
}
export const sidesOf = (s: Session) => (s.watching ? "both sides" : sideName(s.side));
/** The week to open: the last whole one, or the one in hand if there is more to see in it. */
export function front(s: Session, entries: Entry[], own: boolean) {
  const now = latest(s);
  return own || !now || !issue(s, entries, now - 1).lead?.entry ? now : now - 1;
}
