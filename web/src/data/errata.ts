// Where the game knowingly differs from the record, or where the record is not certain. A small mark beside the item
// says so. Ranks were checked against the dated promotions on generals.dk and against Wikipedia, English and Italian, in December 2026.
const UNSURE = "We found no dated source for this rank.";
const people = (text: string, names: string[]) => names.map((name) => [name, text] as const);

/** By the name of a person, unit, tank or campaign, as the game writes it. */
export const ERRATA: Record<string, string> = Object.fromEntries([
  ...people(UNSURE, [
    "Ettore Baldassarre",
    "Pietro Maggiani",
    "Antonio Antonelli",
    "Francesco Argentino",
    "Alessandro de Guidi",
  ]),
  ["Giorgio Masina", "We know that he was a general, but not which grade."],
  [
    "Bernard Freyberg",
    "Sources differ. Some date his promotion to lieutenant general to March 1942, as here, and one to March 1943.",
  ],
  [
    "Leslie Morshead",
    "Sources differ. Some date his promotion to lieutenant general to March 1942, as here, and one to March 1943.",
  ],
  ["2nd Support Group", "It has no article of its own. The link goes to its division."],
  ["201st Guards Brigade", "The 22nd Guards Brigade under its later number. The link goes to that one."],
  ["4th Light Armoured Brigade", "The 4th Armoured Brigade under its later name. The link goes to that one."],
  ["5th Light Division", "It became the 21st Panzer Division in 1941. The link goes to that one."],
  ["1st Free French Brigade", "The link goes to the division that it grew into."],
  ["Panzer III and IV", "Two tanks in one rating. The link goes to the Panzer III."],
  [
    "Long Panzer III and IV",
    "Two tanks in one rating, which is our estimate. The link goes to the Panzer IV.",
  ],
  ["Cruiser", "The A9, A10 and A13 in one rating. The link goes to the A13."],
  ...["Stuart", "Valentine", "Grant", "Sherman"].map((name) => [
    name,
    "This rating is our estimate, set beside those of the board game.",
  ]),
  [
    "Period signs",
    "German, British, Japanese and American signs follow wartime manuals, the British one from July 1943. We found no Italian, Polish or Chinese manual: Italians wear German signs here, Poles British ones and Chinese units American boxes.",
  ],
  ["Gazala", "The strengths at the start are our estimates."],
]);
