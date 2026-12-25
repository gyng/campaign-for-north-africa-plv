// Words for a war against animals, or by them: the news, the papers, and what to do. There is no front, nobody holds a town, and
// what counts is the wheat. Whoever writes here keeps a straight face.
import type { NewsKind, Press } from "../lang/press/press.ts";
import type { Why } from "../sim/core.ts";
import type { GameEvent, Session, Unit } from "../sim/session.ts";
import type { Advert } from "./goods.ts";
import type { Notice } from "./tongues.ts";
import type { News } from "./words.ts";

/** Birds in a point of a mob, and rounds in a ton of ammunition. */
export const [BIRDS, ROUNDS] = [100, 100];
export const isWild = (s: Session) => s.catalog.units.some((u) => u.wild);
/** Whether the player leads the animals. */
export const leadsWild = (s: Session) => s.catalog.units.some((u) => u.wild && u.side === s.side);
/** The share of all the wheat that still stands. */
export function harvest({ catalog, towns }: Session) {
  let [all, left] = [0, 0];
  catalog.towns.forEach(({ wheat }, i) => {
    all += wheat;
    left += wheat * Math.max(towns[i].wheat, 0);
  });
  return all ? left / all : 1;
}
/** How many birds, to the nearest ten. */
export const birds = (points: number) => (Math.round(points * 10) * 10).toLocaleString("en-GB");
/** What it can still fire. */
export const roundsOf = (s: Session, u: Unit) =>
  Math.round(((u.ammo * s.catalog.rules.carry[1] * u.size) / 2) * ROUNDS);

/** Why a unit does what it does, in place of `WHY`: the settlers and their guns, and the emus. `{}` is a farm or a dam. */
const WILD_WHY: [Partial<Record<Why, string>>, Partial<Record<Why, string>>] = [
  {
    holds: "Guards {}",
    stands: "Lies in wait",
    strikes: "Waits until they are close",
    waits: "Fetches rounds",
    rests: "Rests",
  },
  {
    goes: "To {}",
    holds: "Eats at {}",
    stands: "Looks round",
    fallsBack: "Prefers to be elsewhere",
    waits: "Goes to drink",
    rests: "Calms down",
  },
];
export const wildWhy = (s: Session, side: number, why: Why, to: string) =>
  isWild(s) ? WILD_WHY[side === 1 ? 1 : 0][why]?.replace("{}", to) : undefined;
/** What Parliament does, as the emus see it, by the head that the settlers read. Others stay as they are. */
export const WILD_HAPPENED: Partial<Record<string, [head: string, text: string]>> = {
  "Guns to stay at Campion": [
    "Noise to go on",
    "The men with the loud things are staying. The wheat is staying too.",
  ],
  "Guns withdrawn from the wheat belt": [
    "Quiet in the wheat",
    "The men with the loud things have gone away. Nobody knows why they came. The wheat is still here.",
  ],
  "Guns return to the emu front": [
    "Noise again",
    "The men with the loud things are back. They may be after the wheat.",
  ],
  "Newsreel man at the front": [
    "Box on three legs",
    "A man has put a box on three legs beside the wheat. He looks into it and turns a handle. It is not wheat.",
  ],
  "Fresh mobs cross from the east": [
    "Others are coming",
    "It is dry in the east. Others are on their way here, and there is enough.",
  ],
  "Settlers count their losses": [
    "Wheat: how much",
    "There was more wheat last week. There is still a great deal.",
  ],
};

/** What a unit does when the other side comes near, in place of `STANCES`: for the guns, and for the emus. */
export const WILD_STANCES = [
  [
    { name: "Open fire", about: "Fires as soon as a mob is close." },
    { name: "Fire", about: "Fires at mobs that come close, and moves if it has to." },
    { name: "Hold fire", about: "Lies still and lets them eat. For saving rounds." },
  ],
  [
    { name: "Stay", about: "Goes on eating as long as it can." },
    { name: "Shy", about: "Eats, and runs when it is shot at." },
    { name: "Leave early", about: "Goes before anybody is close." },
  ],
] as const;

type Say = (text: string, tone?: News["tone"], at?: boolean) => News;
/** The line for an event, or nothing where the usual one will do. */
export function wildNews(s: Session, e: GameEvent, say: Say, who: string, near: string): News | undefined {
  const { catalog, side, watching } = s;
  const emus = leadsWild(s) && !watching;
  const kind = catalog.units[s.names.get(e.a)?.row ?? -1];
  const many = / (settlers|riders)$/.test(kind?.name ?? "");
  const [has, is] = many ? ["have", "are"] : ["has", "is"];
  const tone = (good: boolean) => (watching ? "plain" : good ? "good" : "bad");
  switch (e.type) {
    case "town": {
      const { name } = catalog.towns[e.a];
      return say(emus ? `${name} has been eaten.` : `The wheat at ${name} is gone.`, tone(emus));
    }
    case "quit":
      return {
        ...say(`${who} has had enough, and leaves the district.`, tone(!emus)),
        head: emus ? `Some have left ${near}` : `A mob quits ${near}`,
      };
    case "retreat":
      return watching || !kind?.wild
        ? undefined
        : say(emus ? `${who} leaves ${near} at a run.` : `${who} withdraws from ${near} in good order.`);
    case "jammed":
      return { ...say(`${who} has jammed near ${near}.`, tone(false)), head: `Gun jams near ${near}` };
    case "noAmmo":
      return say(`${who} ${is} nearly out of rounds.`, "bad");
    case "noWater":
      return say(`${who} ${has} nothing to drink.`, "bad");
    case "left":
      return say(`${who} ${many ? "go" : "goes"} back to barracks.`, tone(kind?.side !== side));
    case "arrived":
      return kind?.wild ? say(`${who} comes out of the scrub near ${near}.`, tone(true)) : undefined;
    default:
      return undefined;
  }
}
/** What the log says of shooting. Nobody shoots back. */
export const shots = (from: string, to: string, near: string, rounds: number, lost: number) =>
  `${from} fired on ${to} near ${near}${rounds > 1 ? `, ${rounds} times` : ""}. ${lost < 1 ? "Hardly a bird fell" : `${lost} in a hundred fell`}.`;

type Heads = Partial<Record<NewsKind, Press["heads"][NewsKind]>>;
/** Headlines, for the paper of the settlers and for that of the emus. */
export const WILD_HEADS: [Heads, Heads] = [
  {
    town: {
      bad: [(p) => `${p}: nothing left to reap`, (p) => `Wheat gone at ${p}`, (p) => `${p} lost to emus`],
      plain: [(p) => `Wheat gone at ${p}`],
    },
    retreat: { plain: [(p) => `Emus withdraw near ${p}`], good: [(p) => `Emus withdraw near ${p}`] },
    fight: { plain: [(p) => `Guns in action near ${p}`, (p) => `Fire opened near ${p}`] },
    arrived: { good: [(_, w) => `${w} in the field`], plain: [(_, w) => `${w} arrives`] },
  },
  {
    town: { good: [(p) => `Wheat at ${p}`, (p) => `${p}: the wheat was good`, (p) => `${p} finished`] },
    retreat: { plain: [(p) => `Wheat near ${p} put off`], bad: [(p) => `Wheat near ${p} put off`] },
    fight: { plain: [(p) => `Noise near the wheat at ${p}`, (p) => `Interruption near ${p}`] },
    arrived: { good: [(_, w) => `${w} has come for the wheat`], plain: [(_, w) => `${w} arrives`] },
  },
];
export const WILD_ADDS: [Press["adds"], Press["adds"]] = [
  {
    good: ["The Minister has been informed.", "Our correspondent counted twelve. The army counted more."],
    bad: ["The Minister has been informed.", "The army reports no casualties of its own."],
  },
  {
    good: ["There was enough for everybody.", "It was dry, and a little warm."],
    bad: ["There is other wheat."],
  },
];
/** What the emus' paper says of shooting. It does not know what a gun is for. */
export const interrupted = (near: string, lost: number) =>
  lost < 1
    ? `A loud noise was heard near ${near}. Everybody went to eat somewhere else.`
    : `A loud noise was heard near ${near}. Some who were there have not been seen since. The rest went to eat somewhere else.`;
/** What the papers count: farms eaten, mobs that left for good, and volleys. */
type Sums = readonly [farms: string, mobs: string, shots: string];
export const WILD_SUMS: readonly [Sums, Sums] = [
  ["Farms eaten bare", "Mobs gone for good", "Times that guns fired"],
  ["Farms finished", "Mobs gone elsewhere", "Loud noises"],
];
/** The picture of the map in the paper. */
export const WILD_MAP: [(p: string) => string, (p: string) => string] = [
  (p) => `The district near ${p}, from the major's own map.`,
  (p) => `Where the wheat is, near ${p}.`,
];

/** What the paper of the wheat belt advertised in 1932. All firms are made up. */
export const WILD_GOODS: [Advert[], Advert[]] = [
  [
    {
      kit: "framed",
      art: "lorry",
      firm: "Boans & Kerr Motors",
      line: "Thirty hundredweight, and willing",
      text: "Takes sixty bags of wheat to the siding. Not tested against birds.",
      price: "£285",
    },
    {
      kit: "key",
      art: "boot",
      firm: "Merredin Boot Co.",
      line: "For men who walk their fences",
      text: "Kip uppers, double sole. Bring the old pair and we will look at them kindly.",
      price: "14/6",
    },
    {
      kit: "star",
      art: "tin",
      firm: "Dingo Creek Netting",
      line: "Six feet high",
      text: "A rabbit cannot get under it. For other animals, please write to us first.",
      price: "38/- a mile of wire",
    },
    {
      kit: "black",
      art: "cup",
      firm: "Billabong Tea",
      line: "Good at the back of the harvester",
      text: "Black, sweet, and stronger than the price of wheat.",
      price: "2/2 a pound",
    },
    {
      kit: "lean",
      art: "wireless",
      firm: "Westralian Wireless",
      line: "Perth, clear as a bell, after dark",
      text: "Four valves and a horn. Wheat prices at seven, dance music at eight.",
      price: "£14/10/-",
    },
    {
      kit: "framed",
      art: "soap",
      firm: "Salmon Gum Soap",
      line: "It lathers in bore water",
      text: "Three bars in a wrapper. Takes off red dust, engine oil and most opinions.",
      price: "9d",
    },
    {
      kit: "black",
      art: "coin",
      firm: "Settlers' Mutual",
      line: "Fire, hail and flood",
      text: "Our policies do not mention emus. We are looking into it.",
    },
    {
      kit: "rings",
      art: "bottle",
      firm: "Goldfields Ginger Beer",
      line: "Cold, if you have ice",
      text: "At every siding from Northam to Southern Cross.",
      price: "4d",
    },
  ],
  [
    {
      kit: "framed",
      art: "plate",
      firm: "Wheat",
      line: "Now ripe",
      text: "At all farms. No fence worth the name.",
    },
    {
      kit: "black",
      art: "cup",
      firm: "Water",
      line: "Also good",
      text: "At the dam, mornings and evenings.",
    },
    {
      kit: "key",
      art: "eye",
      firm: "Keep watch",
      line: "One bird stands, the rest eat",
      text: "Take turns.",
    },
    {
      kit: "star",
      art: "plate",
      firm: "More wheat",
      line: "South of the railway",
      text: "As good as the wheat in the north.",
    },
    {
      kit: "lean",
      art: "umbrella",
      firm: "Shade",
      line: "Under the salmon gums",
      text: "Free at noon. Bring wheat.",
    },
    { kit: "rings", art: "eye", firm: "Buttons", line: "Not wheat", text: "Shiny. Swallow with care." },
    {
      kit: "framed",
      art: "plate",
      firm: "Barley",
      line: "It is not wheat",
      text: "We mention it for completeness.",
    },
  ],
];
export const WILD_NOTICES: [Notice[], Notice[]] = [
  [
    ["Lost", "Forty yards of fence near Lake Brown. It was standing on Monday."],
    ["Church", "Harvest thanksgiving at Walgoolan is put off until the harvest is known."],
    ["To visitors", "Guests who drive out to see the war are asked to shut the gates."],
    [
      "Cricket",
      "Burracoppin against Westonia, Saturday at one. The outfield has been eaten and is in good order.",
    ],
    ["Wanted", "Chaff bags, any number. Also a man to sit up at night. Own rifle an advantage."],
    ["Correction", "The bird in last week's photograph was standing, not running. We regret the error."],
    ["Rail", "The siding at Warralakin takes wheat on Tuesdays and Fridays, if there is any."],
    ["Water", "Leave some in the tank for the next man. He may be you."],
    ["Skins", "Emu skins bought. Clean, dry, and not more holes than necessary."],
    ["Dance", "Hall at Campion, the 19th. Ladies a plate. Major Meredith's party is invited."],
  ],
  [
    ["Wheat", "There is wheat."],
    ["Lost", "One chick, striped. Has been found. Was in the wheat."],
    ["Fence", "The fence has a hole in it. The hole is to the left of the fence."],
    ["Correction", "Last week we wrote that there was wheat at the salt lake. It was salt."],
    ["Weather", "If it rains, it is wet. The wheat does not mind."],
    ["Children", "Fathers are reminded that the eggs are theirs to sit on."],
    ["Stones", "Swallow a few small ones. It helps with the wheat."],
  ],
];
/** Six small notices, others each week, and lines of small print where there are enough of them. */
export function wildNotices(side: number, number: number): { notices: Notice[]; small: Notice[] } {
  const all = WILD_NOTICES[side];
  const from = (n: number, i: number) => all[(number * 5 + n + i) % all.length];
  return {
    notices: Array.from({ length: 6 }, (_, i) => from(0, i)),
    small: all.length < 9 ? [] : [0, 1, 2].map((i) => from(6, i)),
  };
}
