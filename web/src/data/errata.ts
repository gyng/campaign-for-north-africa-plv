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
    "German, British, Japanese and American signs follow wartime manuals, the British one from July 1943. Soviet signs are from a US handbook of 1946, TM 30-430, chapter XII, and British and Japanese staffs get no flags of their own for corps and armies here. We found no Italian, Polish or Chinese manual: Italians wear German signs here, Poles British ones and Chinese units American boxes.",
  ],
  ["Gazala", "The strengths at the start are our estimates."],
  [
    "The road to Moscow",
    "The strengths are our estimates. In August 1941 Hitler sent Guderian's tanks to Kiev and some of Hoth's to Leningrad. Here nobody takes them away. Corps keep the divisions of 22 June, though in the real war divisions changed corps often.",
  ],
  [
    "Panzer 38(t) and IV",
    "Panzer Group 3 had Czech tanks for the most part. They are drawn as Panzer III here, and the rating is our estimate.",
  ],
  ["BT-7 and T-26", "Two light tanks in one rating, which is our estimate. The link goes to the BT."],
  [
    "T-34 and KV-1",
    "Two tanks in one rating, which is our estimate. In June 1941 the 6th Mechanized Corps had 352 or more of them, and older tanks besides.",
  ],
  ["6th Mechanized Corps", "The link goes to the division that it grew into."],
  ["XXIV Panzer Corps", "Until 1942 the corps with tanks were called motorized army corps."],
  ["11th Army", "It belonged to the Northwestern Front, beside this one."],
  ["Yartsevo Group", "It has no article of its own. The link goes to the battle."],
  [
    "Konstantin Rokossovsky",
    "Sources differ on when he became a lieutenant general, in July or in September 1941. Here he still is a major general.",
  ],
  [
    "Leonid Govorov",
    "Dmitry Lelyushenko led this army first, until he was wounded on 18 October. His rank was Major General of Artillery.",
  ],
  [
    "Pavel Kurochkin",
    "He took this army over on 6 July 1941. Fyodor Remezov led it for the ten days before that.",
  ],
  [
    "Pyotr Sobennikov",
    "This army had five commanders in its first three months. He led it from September to 10 October.",
  ],
  ["Mikhail Yefremov", "He led this army from 25 October 1941. Dmitry Onuprienko had raised it."],
  ["Ferdinand Schaal", "He became a general of panzer troops on 1 October 1941."],
  ["Ivan Konev", "He led the 19th Army until September, and the whole front after that."],
  ["Georg-Hans Reinhardt", "He led this corps until 5 October, and Panzer Group 3 after that."],
]);
