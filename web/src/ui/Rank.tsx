// The mark of a rank as its own army wore it, small enough to stand before a name.
import type { ReactNode } from "react";
import type { Nation } from "../data/look.ts";
import { Tip } from "./kit.tsx";

type Mark =
  | "star"
  | "corner"
  | "pip"
  | "crown"
  | "sword"
  | "batons"
  | "eagle"
  | "leaf"
  | "marshal"
  | "bar"
  | "diamond";
/** Armies whose units fly a flag of their own, and not that of their camp. */
const ALONE = [
  "polish",
  "french",
  "azad",
  "southkorean",
  "turkish",
  "volunteer",
  "nlf",
  "southvietnamese",
  "westgerman",
  "eastgerman",
  "egyptian",
  "syrian",
  "saudi",
  "kuwaiti",
  "afghan",
  "afghan1980",
  "afghan1987",
] as const;
type Army = Nation | (typeof ALONE)[number] | "sovietlate";
/** What lies behind the marks: the German braid, and the zigzag of an Italian or a Polish general. */
const GROUND: Partial<Record<Army, "braid" | "zigzag" | "tab">> = {
  german: "braid",
  japanese: "tab",
  chinese: "tab",
  italian: "zigzag",
  polish: "zigzag",
};

const stars = (n: number): Mark[] => Array<Mark>(n).fill("star");
const bars = (n: number): Mark[] => Array<Mark>(n).fill("bar");
const corners = (n: number): Mark[] => Array<Mark>(n).fill("corner");
const diamonds = (n: number): Mark[] => Array<Mark>(n).fill("diamond");
const pips = (n: number): Mark[] => Array<Mark>(n).fill("pip");
const MARKS: Record<Army, Record<string, Mark[]>> = {
  // As on the collar from 1938: one star to three in each class. Generals wore them on gold, field officers on red and gold.
  japanese: {
    "Lieutenant Colonel": stars(2),
    Colonel: stars(3),
    "Major General": stars(1),
    "Lieutenant General": stars(2),
    General: stars(3),
  },
  american: {
    "Lieutenant Colonel": ["leaf"],
    Colonel: ["eagle"],
    "Brigadier General": stars(1),
    "Major General": stars(2),
    "Lieutenant General": stars(3),
    General: stars(4),
    "General of the Army": stars(5),
  },
  // Three-pointed stars, on gold for a general. "General" here is the rank or its title: both wore three.
  chinese: {
    "Major General": corners(1),
    "Lieutenant General": corners(2),
    General: corners(3),
  },
  // Brass stars on the collar for generals since May 1940, and red bars for officers below. A marshal had one big star.
  soviet: {
    // Diamonds until May 1940, when generals came back.
    Kombrig: diamonds(1),
    Komdiv: diamonds(2),
    Komkor: diamonds(3),
    "Komandarm 2nd rank": diamonds(4),
    "Komandarm 1st rank": ["star", ...diamonds(4)],
    Colonel: bars(4),
    "Major General": stars(2),
    "Lieutenant General": stars(3),
    "Colonel General": stars(4),
    "Army General": stars(5),
    "Marshal of the Soviet Union": ["marshal"],
  },
  // From 1943 on the shoulder, and here as in the 1980s.
  sovietlate: {
    "Lieutenant Colonel": stars(2),
    Colonel: stars(3),
    "Major General": stars(1),
    "Lieutenant General": stars(2),
    "Colonel General": stars(3),
  },
  commonwealth: {
    "Lieutenant Colonel": ["crown", ...pips(1)],
    Brigadier: ["crown", ...pips(3)],
    "Major General": ["sword", ...pips(1)],
    "Lieutenant General": ["sword", "crown"],
    General: ["sword", "crown", ...pips(1)],
    "Field Marshal": ["batons", "crown"],
  },
  // Officers below a general have silver braid and gold pips. Generals have it the other way round, and a major general
  // wears the bare braid.
  german: {
    Captain: pips(2),
    Major: [],
    "Lieutenant Colonel": pips(1),
    Colonel: pips(2),
    "Major General": [],
    "Lieutenant General": pips(1),
    General: pips(2),
    "Colonel General": pips(3),
    "Field Marshal": ["batons"],
  },
  // "General" is all that we know of some, so they get no stars.
  italian: {
    "Brigadier General": stars(1),
    "Major General": stars(2),
    General: [],
    Marshal: stars(4),
  },
  polish: { "Brigadier General": stars(1) },
  french: { "Brigadier General": stars(2), "Major General": stars(3) },
  // We found no reliable picture of the badges of the Indian National Army.
  azad: {},
  // Nor of those of the two Korean armies and the Turkish army in 1950.
  northkorean: {},
  // Heraldic roses for field officers and lions for generals. We have drawn neither, so these wear only their names.
  finnish: {},
  // Suns of gold on the shoulders, which we have not drawn.
  argentine: {},
  // Nor the badges of the People's Revolutionary Army.
  grenadian: {},
  // Eagles, stars and crossed swords, which we have not drawn.
  iraqi: {},
  // The fronts of the resistance had leaders and no ranks. The badges of the army in Kabul changed with its flag, and we have
  // not drawn them.
  mujahideen: {},
  afghan: {},
  afghan1980: {},
  afghan1987: {},
  // The leader of a mob has black plumes. It needs no other mark.
  emu: {},
  // Nobody in the war of 1985 has a name, and so nobody has a rank.
  westgerman: {},
  eastgerman: {},
  egyptian: {},
  syrian: {},
  saudi: {},
  kuwaiti: {},
  southkorean: {},
  turkish: {},
  // Nor of those of the two Vietnamese armies in 1972.
  northvietnamese: {},
  nlf: {},
  southvietnamese: {},
  // The Chinese army had no ranks before 1955.
  volunteer: {},
};

const SHAPES: Record<Mark, ReactNode> = {
  star: <path d="M5 1.6l1.1 2.4 2.6.3-1.9 1.8.5 2.6L5 7.4 2.7 8.7l.5-2.6L1.3 4.3 3.9 4z" />,
  corner: <path d="M5 .8 6.5 4.6 9.2 8.4 5 7.4.8 8.4 3.5 4.6z" />,
  diamond: <path d="M5 1.4 7.6 5 5 8.6 2.4 5z" />,
  bar: <path d="M2.6 1.8h4.8v6.4H2.6z" />,
  marshal: <path d="M5-.6l1.5 3.3 3.6.4-2.7 2.4.8 3.5L5 7.2 1.8 9l.8-3.5L-.1 3.1l3.6-.4z" />,
  pip: <path d="M5 1l1.2 2.8L9 5 6.2 6.2 5 9 3.8 6.2 1 5l2.8-1.2z" />,
  crown: <path d="M1.4 8.8 1 4l2 1.4L5 2l2 3.4L9 4l-.4 4.8zM4.3 1.2h1.4v1H4.3z" />,
  sword: <path d="M1.2 1.9 2 1.2l6.8 6.9-.7.7zM7.6.9l1.6 1.5-6.7 6.8L.9 7.6z" />,
  // Both in silver: the eagle of a colonel, and the oak leaf below it.
  eagle: <path d="M5 2.2 5.7 3 9.6 1.6 8.6 4.6 6.3 5.6 6.8 8.4 5 7.4 3.2 8.4 3.7 5.6 1.4 4.6.4 1.6 4.3 3z" />,
  leaf: (
    <path d="M5 .8 6.4 2.4 8.4 2.6 7.6 4.6 8.4 6.4 6 6.6 5.4 9.2H4.6L4 6.6 1.6 6.4 2.4 4.6 1.6 2.6 3.6 2.4z" />
  ),
  batons: <path d="M.8 2.4 2.4.8l6.8 6.8-1.6 1.6zM7.6.8l1.6 1.6-6.8 6.8L.8 7.6z" />,
};

/** `flag` is the unit's own flag, where it is not that of its side. */
export function Rank({ rank, nation, flag }: { rank: string; nation: Army; flag?: string }) {
  const army = ALONE.find((a) => a === flag) ?? nation;
  const marks = MARKS[army][rank];
  if (!marks) return null;
  const ground = GROUND[army];
  const wide = Math.max(marks.length * 10, 14) + (ground ? 6 : 0);
  const from = (wide - marks.length * 10) / 2;
  const steps = Array.from({ length: Math.ceil(wide / 4) }, (_, i) => `l2 ${i % 2 ? 7 : -7}h2`);
  return (
    <Tip text={rank}>
      <svg
        className={`rank ${army} ${/General|Marshal/.test(rank) ? "" : "field"}`}
        viewBox={`0 0 ${wide} 12`}
        width={wide * 1.15}
        height={13.8}
        role="img"
        aria-label={rank}
      >
        {ground === "braid" && (
          <>
            <rect className="board" width={wide} height="12" rx="2" />
            <path
              className="cord"
              d={`M0 6${Array.from({ length: Math.ceil(wide / 6) }, () => "q1.5-7 3 0t3 0").join("")}`}
            />
          </>
        )}
        {ground === "tab" && (
          <>
            <rect className="board" width={wide} height="12" rx="1" />
            <path className="cord" d={`M0 1.4H${wide}M0 10.6H${wide}`} />
          </>
        )}
        {ground === "zigzag" && <path className="cord" d={`M-1 9.5${steps.join("")}`} />}
        {marks.map((mark, i) => (
          <g key={i} transform={`translate(${from + i * 10} 1)`}>
            {SHAPES[mark]}
          </g>
        ))}
      </svg>
    </Tip>
  );
}
