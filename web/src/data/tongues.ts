// The newspapers' own languages: the text that is ready before anything happens. News is always in English.
// Each has its English beside it, for the reader who asks. The slogans marked "real" hung on walls in those years.
import type { Style } from "./paper.ts";
import { NOTICES_1931 } from "./thirties.ts";
import { seasonal } from "./words.ts";

/** Text in the paper's language and in English, or only in English. */
export type Words = string | readonly [own: string, english: string];
export type Notice = readonly [title: Words, text: Words];

export const LANG: Record<Style, string> = {
  british: "en-GB",
  american: "en-US",
  italian: "it",
  german: "de",
  soviet: "ru",
  japanese: "ja",
  chinese: "zh-Hant",
};
/** In English the side matters, as the three papers in it share this page of text. */
type Fixed = {
  abroad: Words;
  figures: Words;
  weather: Words;
  history: Words;
  censor: Words;
  /** Stands where there is no picture. */
  withheld: Words;
  /** Heads the lines of small print. */
  small: Words;
  number: (n: number) => Words;
};
const ENGLISH: Fixed = {
  abroad: "News from abroad",
  figures: "The week in figures",
  weather: "The weather",
  history: "As the history books have it",
  censor: "Passed by the censor.",
  withheld: "Photograph withheld by the censor.",
  small: "Small advertisements",
  number: (n) => (seasonal() ? `No. ${n}` : `Year 1, No. ${n}`),
};
const NUMERALS = "〇一二三四五六七八九";
/** A number under 100 as it was written in upright text. */
export function kanji(n: number) {
  const [tens, ones] = [Math.floor(n / 10), n % 10];
  return `${tens > 1 ? NUMERALS[tens] : ""}${tens ? "十" : ""}${ones || !tens ? NUMERALS[ones] : ""}`;
}
const FIXED: Partial<Record<Style, Fixed>> = {
  italian: {
    abroad: ["Notizie dall'estero", "News from abroad"],
    figures: ["La settimana in cifre", "The week in figures"],
    weather: ["Il tempo che fa", "The weather"],
    history: ["Dai libri di storia", "From the history books"],
    censor: ["Visto dalla censura.", "Seen by the censor."],
    withheld: ["Fotografia trattenuta dalla censura.", "Photograph withheld by the censor."],
    small: ["Piccola pubblicità", "Small advertisements"],
    number: (n) => [`Anno I - N. ${n}`, `Year 1, No. ${n}`],
  },
  german: {
    abroad: ["Aus aller Welt", "From all the world"],
    figures: ["Die Woche in Zahlen", "The week in figures"],
    weather: ["Das Wetter", "The weather"],
    history: ["Aus den Geschichtsbüchern", "From the history books"],
    censor: ["Von der Zensur geprüft.", "Checked by the censor."],
    withheld: ["Bild von der Zensur zurückgehalten.", "Picture held back by the censor."],
    small: ["Kleine Anzeigen", "Small advertisements"],
    number: (n) => [`1. Jahrgang / Nr. ${n}`, `Year 1, No. ${n}`],
  },
  soviet: {
    abroad: ["За рубежом", "Abroad"],
    figures: ["Неделя в цифрах", "The week in figures"],
    weather: ["Погода", "The weather"],
    history: ["Из книг по истории", "From the history books"],
    censor: ["Проверено военной цензурой.", "Checked by the military censor."],
    withheld: ["Снимок задержан военной цензурой.", "Picture held back by the military censor."],
    small: ["Объявления", "Notices"],
    number: (n) => [`№ ${n}`, `No. ${n}`],
  },
  japanese: {
    abroad: ["海外電報", "Telegrams from abroad"],
    figures: ["今週の數字", "This week's figures"],
    weather: ["天氣", "The weather"],
    history: ["歷史の書より", "From the history books"],
    censor: ["檢閲濟。", "Passed by the censor."],
    withheld: ["寫眞不許可", "Photograph not permitted"],
    small: ["案内廣告", "Small advertisements"],
    number: (n) => [`第${kanji(n)}號`, `No. ${n}`],
  },
  chinese: {
    abroad: ["國際新聞", "World news"],
    figures: ["一週統計", "The week in figures"],
    weather: ["天氣報告", "Weather report"],
    history: ["史書所載", "What the history books say"],
    censor: ["本報已經檢查。", "This paper has been inspected."],
    withheld: ["照片奉檢免登", "Photograph left out by order of the censor"],
    small: ["分類小廣告", "Small advertisements"],
    number: (n) => [`第${kanji(n)}號`, `No. ${n}`],
  },
};
export const fixed = (style: Style) => FIXED[style] ?? ENGLISH;

const DAY_NAMES = { japanese: "日月火水木金土", chinese: "日一二三四五六" };
/** The date as the paper prints it. Japan counted the years of Shōwa, China those of the Republic. */
export function dateline(style: Style, at: Date): Words {
  const how = { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" } as const;
  const english = at.toLocaleDateString("en-GB", how);
  const [y, m, d] = [at.getUTCFullYear(), kanji(at.getUTCMonth() + 1), kanji(at.getUTCDate())];
  if (style === "japanese")
    return [`昭和${kanji(y - 1925)}年${m}月${d}日 ${DAY_NAMES.japanese[at.getUTCDay()]}曜日`, english];
  if (style === "chinese")
    return [`民國${kanji(y - 1911)}年${m}月${d}日 星期${DAY_NAMES.chinese[at.getUTCDay()]}`, english];
  return style === "british" || style === "american"
    ? english
    : [at.toLocaleDateString(LANG[style], how), english];
}

/** Small notices that fill a column. */
const BRITISH: Notice[] = [
  ["Salvage", "Tins, rags, paper and string are wanted. Hand them to your quartermaster."],
  ["Look after your boots", "Grease them on Sundays. A wet boot dries slowly, and never by the fire."],
  // Real.
  ["Careless talk costs lives", "The man beside you may be a friend. His friend may not be."],
  ["For sale", "Mouth organ, two notes missing. Suits a player who does not need them."],
  ["Chess", "White to move and win in three. The solution is with the paper that did not arrive."],
  ["To our readers", "Pass this copy on. Four men can read one paper, if one of them reads aloud."],
  // Real.
  ["Is your journey really necessary?", "The front thinks not. Save petrol."],
  ["Blackout", "Hood your lamp. A match can be seen for a mile."],
  ["Correction", "The mule in last week's photograph was not the colonel's. We regret the error."],
  ["Lost", "One lorry, three tons. The finder may keep the spare wheel."],
  ["Write home", "Letters under one ounce go free. Say nothing of where you are."],
  ["Stamps", "Collector seeks stamps of all countries. Used envelopes will do."],
];
const NOTICES: Partial<Record<Style, Notice[]>> = {
  american: [
    // Real.
    ["Loose lips might sink ships", "If you tell where you are going, you may not get there."],
    ["Lost", "One jeep. Answers to no name. The finder may keep the mud."],
    // Real.
    ["Use it up, wear it out", "Make it do, or do without."],
    ["Mail call", "Write on one side only. The censor has scissors."],
    ["Ball game", "Sunday at two, behind the motor pool. Bring a ball."],
    ["Correction", "The coffee in last week's report was not coffee. We regret the error."],
    ["Chow", "Second helpings after the first line has eaten. There is no second line."],
    ["Swap", "Four cans of hash for one of peaches. No questions."],
  ],
  italian: [
    // Real.
    [
      ["Taci!", "Be quiet!"],
      ["Il nemico ti ascolta.", "The enemy is listening."],
    ],
    [
      ["Acqua per la pasta", "Water for pasta"],
      ["Un litro a testa. Quella di cottura si riusa.", "One litre a head. The cooking water is used again."],
    ],
    [
      ["Cercasi cuoco", "Cook wanted"],
      [
        "Con pentola propria. Deve cuocere al dente anche sotto il fuoco.",
        "With his own pot. Must cook al dente even under fire.",
      ],
    ],
    [
      ["Oscuramento", "Blackout"],
      [
        "Coprite le lampade. Un fiammifero si vede da lontano.",
        "Cover your lamps. A match is seen from afar.",
      ],
    ],
    [
      ["Taniche", "Jerrycans"],
      ["Non perdono. Restituite le vuote.", "They do not leak. Return the empty ones."],
    ],
    [
      ["Sabbia", "Sand"],
      [
        "Scuotete la coperta prima di dormire e gli scarponi prima di alzarvi.",
        "Shake your blanket before you sleep, and your boots before you get up.",
      ],
    ],
    [
      ["Rettifica", "Correction"],
      ["Il mulo della foto non era del colonnello.", "The mule in the photograph was not the colonel's."],
    ],
    [
      ["Scacchi", "Chess"],
      ["Il Bianco muove e vince in tre mosse.", "White moves and wins in three."],
    ],
  ],
  german: [
    // Real.
    [
      ["Feind hört mit!", "The enemy is listening!"],
      ["Schweigen hilft.", "Silence helps."],
    ],
    [
      ["Verdunkelung", "Blackout"],
      ["Von Sonnenuntergang bis Sonnenaufgang.", "From sunset to sunrise."],
    ],
    [
      ["Feldpost", "Field post"],
      [
        "Briefe bis 250 Gramm sind frei. Feldpostnummer deutlich schreiben!",
        "Letters up to 250 grams go free. Write the field post number clearly!",
      ],
    ],
    [
      ["Altmaterial", "Salvage"],
      ["Lumpen, Papier und Blech gehören in die Sammlung.", "Rags, paper and tin belong in the collection."],
    ],
    [
      ["Tausche", "Exchange"],
      ["Zwei Paar Socken gegen ein gutes Buch.", "Two pairs of socks for one good book."],
    ],
    [
      ["Verloren", "Lost"],
      [
        "Ein Lkw, drei Tonnen. Der Finder darf das Reserverad behalten.",
        "One lorry, three tons. The finder may keep the spare wheel.",
      ],
    ],
    [
      ["Berichtigung", "Correction"],
      [
        "Der Esel auf dem Bild gehörte nicht dem Oberst.",
        "The donkey in the picture did not belong to the colonel.",
      ],
    ],
    [
      ["Schach", "Chess"],
      ["Weiß zieht und setzt in drei Zügen matt.", "White moves, and mates in three."],
    ],
  ],
  soviet: [
    // Real.
    [
      ["Не болтай!", "Do not chatter!"],
      ["Враг подслушивает.", "The enemy is listening in."],
    ],
    [
      ["Полевая почта", "Field post"],
      [
        "Письма с фронта идут бесплатно. Сложи лист треугольником.",
        "Letters from the front go free. Fold the sheet into a triangle.",
      ],
    ],
    [
      ["Береги бензин", "Save petrol"],
      ["На стоянке глуши мотор.", "Turn off the engine when you stop."],
    ],
    [
      ["Соблюдай маскировку", "Mind your camouflage"],
      ["Огонёк папиросы виден издалека.", "A lit cigarette is seen from afar."],
    ],
    [
      ["Прочёл — передай", "Read it, pass it on"],
      ["Одна газета на взвод.", "One newspaper for a platoon."],
    ],
    [
      ["Валенки", "Felt boots"],
      ["Суши ночью, но не у самой печи.", "Dry them at night, but not right by the stove."],
    ],
    [
      ["Шахматы", "Chess"],
      ["Белые начинают и дают мат в три хода.", "White begins, and mates in three moves."],
    ],
    [
      ["Требуется", "Wanted"],
      ["Гармонист. Гармонь имеется.", "An accordion player. There is an accordion."],
    ],
  ],
  japanese: [
    [
      ["燈火管制", "Blackout"],
      ["窓より光を漏らすべからず。", "Let no light escape from the window."],
    ],
    // Real.
    [
      ["ぜいたくは敵だ", "Luxury is the enemy"],
      ["節米にも御協力下さい。", "Please help to save rice too."],
    ],
    [
      ["軍事郵便", "Forces' mail"],
      ["部隊名は正しく書くこと。", "Write the name of the unit correctly."],
    ],
    [
      ["慰問袋", "Comfort bags"],
      ["手紙一通が何よりの品。", "A letter is the best thing to put in."],
    ],
    [
      ["尋ね物", "Lost"],
      ["自轉車一臺。鈴なし。", "One bicycle. No bell."],
    ],
    [
      ["訂正", "Correction"],
      ["前號の馬は隊長殿の馬に非ず。", "The horse in our last issue was not the commander's."],
    ],
    [
      ["詰將棋", "Shogi problem"],
      ["三手詰。答は次號。", "Mate in three. The answer is in the next issue."],
    ],
    [
      ["俳句募集", "Haiku wanted"],
      ["季題は「雨」。葉書にて。", "The theme is rain. Send a postcard."],
    ],
  ],
  chinese: [
    // Real.
    [
      ["有錢出錢", "Who has money gives money"],
      ["有力出力。", "Who has strength gives strength."],
    ],
    [
      ["募集棉衣", "Padded clothes wanted"],
      ["天氣漸寒，請速捐送。", "It is growing cold. Please send them soon."],
    ],
    [
      ["防空須知", "In an air raid"],
      ["聞警報，熄燈火。", "When you hear the alarm, put out the lights."],
    ],
    [
      ["尋人", "Looking for"],
      ["見報請即來信。", "If you read this, please write at once."],
    ],
    [
      ["更正", "Correction"],
      ["昨日所載之騾，非團長之騾。", "The mule in yesterday's paper was not the colonel's."],
    ],
    [
      ["渡輪", "Ferry"],
      ["早七時開，遇雨照常。", "Leaves at seven in the morning, rain or shine."],
    ],
    [
      ["棋局", "Chess problem"],
      ["紅先勝。答案明日刊出。", "Red moves first and wins. The answer comes tomorrow."],
    ],
    [
      ["代寫書信", "Letters written"],
      ["每封三分，不收急費。", "Three cents each. No charge for haste."],
    ],
  ],
};
/** Six of them, others each week. */
export function notices(style: Style, number: number, look = ""): Notice[] {
  const all = (look === "maple" && NOTICES_1931[style]) || (NOTICES[style] ?? BRITISH);
  return Array.from({ length: 6 }, (_, i) => all[(number * 5 + i) % all.length]);
}
