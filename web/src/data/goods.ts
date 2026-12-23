// What the newspapers advertise, in their own languages. All firms are made up. The layouts, and the way such adverts
// talk, are after papers of those years: L'Avvenire d'Italia (1941), Keijō Nippō (1942), Ta Kung Pao (1938) and the
// Hongkong Daily Press (1941).
import type { Style } from "./paper.ts";
import type { Words } from "./tongues.ts";

export type Art =
  | "tin"
  | "bottle"
  | "boot"
  | "razor"
  | "lamp"
  | "wireless"
  | "lorry"
  | "cup"
  | "plate"
  | "pen"
  | "umbrella"
  | "soap"
  | "eye"
  | "coin";
/**
 * How it is laid out: in a double border, white on black, with a price in a star, in a Greek key border, in stepped rings
 * round the picture, on a panel that leans, on a black band that reads downwards, or as lines of small print.
 */
export type Kit = "framed" | "black" | "star" | "key" | "rings" | "lean" | "band" | "small";
export type Advert = { kit: Kit; art?: Art; firm: Words; line: Words; text: Words; price?: string };

const BRITISH: Advert[] = [
  {
    kit: "framed",
    art: "cup",
    firm: "Camel & Kettle",
    line: "The tea that stays hot",
    text: "In tins of a quarter. Ask at your canteen.",
    price: "6d.",
  },
  {
    kit: "key",
    art: "boot",
    firm: "Marchwell",
    line: "Of special interest to walkers",
    text: "Double soles and iron heels. All sizes stocked. Inspection cordially invited.",
    price: "12/6",
  },
  {
    kit: "black",
    art: "razor",
    firm: "Keenedge",
    line: "A clean chin in cold water",
    text: "Seven blades, one for each day of a quiet week.",
  },
  {
    kit: "framed",
    art: "wireless",
    firm: "Aeolus Radio",
    line: "The world in your tent",
    text: "Five valves. Short and medium wave. Battery extra.",
    price: "£9 10s.",
  },
  {
    kit: "lean",
    art: "bottle",
    firm: "Old Sapper",
    line: "Equalled by many, imitated by none",
    text: "Ginger beer. Also in pints. Obtainable nearly everywhere.",
  },
  {
    kit: "star",
    art: "soap",
    firm: "Lathermoor",
    line: "It lathers in hard water",
    text: "One cake lasts a month, and longer if you lend it to nobody.",
    price: "4d.",
  },
  {
    kit: "black",
    art: "pen",
    firm: "Ledger Pens",
    line: "Write home tonight",
    text: "The nib that does not blot. Ink tablets free with each pen.",
  },
];
const AMERICAN: Advert[] = [
  {
    kit: "framed",
    art: "cup",
    firm: "Mudlark Coffee",
    line: "Good to the last sergeant",
    text: "Vacuum packed. Opens with a bayonet.",
    price: "29¢",
  },
  {
    kit: "star",
    art: "razor",
    firm: "Keenedge",
    line: "Look sharp for inspection",
    text: "Ten blades to the pack. Works in a helmet.",
    price: "10¢",
  },
  {
    kit: "lean",
    art: "bottle",
    firm: "Fizz-Bang Cola",
    line: "The pause that is over too soon",
    text: "Ice cold where there is ice.",
  },
  {
    kit: "key",
    art: "coin",
    firm: "War Bonds",
    line: "Put ten per cent to work",
    text: "Ask your company clerk. He has the forms, and plenty of them.",
  },
  {
    kit: "black",
    art: "pen",
    firm: "Ledger Pens",
    line: "Write home tonight",
    text: "She has the time. Do you?",
  },
  {
    kit: "framed",
    art: "wireless",
    firm: "Aeolus Radio",
    line: "Dance music in the mess tent",
    text: "Five tubes. Short and long wave. Battery extra.",
    price: "$19.95",
  },
];
const ITALIAN: Advert[] = [
  {
    kit: "framed",
    art: "plate",
    firm: ["Pastificio Duna", "Dune Pasta Works"],
    line: ["Spaghetti che non aspettano nessuno", "Spaghetti that waits for nobody"],
    text: ["Nove minuti. Otto, se avete fretta.", "Nine minutes. Eight, if you are in a hurry."],
    price: "L. 3,20",
  },
  {
    kit: "lean",
    art: "bottle",
    firm: ["Cantina del Pozzo", "The Well Winery"],
    line: ["Rosso, e mai caldo a lungo", "Red, and never warm for long"],
    text: [
      "Sei bottiglie per cassa. La cassa è un'ottima sedia.",
      "Six bottles to a crate. The crate makes an excellent chair.",
    ],
  },
  {
    kit: "key",
    art: "coin",
    firm: ["Banca dell'Oasi", "Bank of the Oasis"],
    line: ["Tutte le operazioni di banca", "All banking business"],
    text: ["Capitale sociale L. 5.000. Riserve: d'acqua.", "Share capital 5,000 lire. Reserves: of water."],
  },
  {
    kit: "star",
    art: "cup",
    firm: ["Surrogato Cammello", "Camel Coffee Substitute"],
    line: ["Quasi caffè", "Almost coffee"],
    text: ["Si beve caldo, e in fretta.", "To be drunk hot, and quickly."],
    price: "L. 1,50",
  },
  {
    kit: "black",
    art: "razor",
    firm: ["Lama Zefiro", "Zephyr Blades"],
    line: ["Viso liscio con l'acqua fredda", "A smooth face with cold water"],
    text: ["In vendita presso i migliori barbieri.", "On sale at the best barbers."],
  },
  {
    kit: "framed",
    art: "wireless",
    firm: ["Radio Eolo", "Aeolus Radio"],
    line: ["Il mondo nella vostra tenda", "The world in your tent"],
    text: ["Cinque valvole. Onde corte e medie.", "Five valves. Short and medium wave."],
    price: "L. 980",
  },
  {
    kit: "black",
    art: "pen",
    firm: ["Penne Airone", "Heron Pens"],
    line: ["Scrivete a casa stasera", "Write home tonight"],
    text: ["Il pennino che non macchia.", "The nib that does not blot."],
  },
];
const GERMAN: Advert[] = [
  {
    kit: "framed",
    art: "cup",
    firm: ["Kamel-Ersatzkaffee", "Camel Coffee Substitute"],
    line: ["Fast wie Bohnenkaffee", "Almost like real coffee"],
    text: ["Im Halbpfundpaket. Schmeckt auch kalt.", "In half-pound packets. Good cold as well."],
    price: "35 Pf.",
  },
  {
    kit: "black",
    art: "razor",
    firm: ["Morgentau Klingen", "Morning Dew Blades"],
    line: ["Glatt auch mit kaltem Wasser", "Smooth even with cold water"],
    text: ["Zehn Stück im Päckchen.", "Ten in a packet."],
  },
  {
    kit: "framed",
    art: "wireless",
    firm: ["Äolus Radio", "Aeolus Radio"],
    line: ["Die Welt im Zelt", "The world in your tent"],
    text: ["Fünf Röhren. Kurz- und Mittelwelle.", "Five valves. Short and medium wave."],
    price: "RM 148,-",
  },
  {
    kit: "star",
    art: "soap",
    firm: ["Seife Schneeweiß", "Snow-White Soap"],
    line: ["Schäumt auch in hartem Wasser", "Lathers even in hard water"],
    text: [
      "Abgabe nur auf Seifenkarte. Ein Stück reicht einen Monat.",
      "Sold only against a soap card. One cake lasts a month.",
    ],
    price: "20 Pf.",
  },
  {
    kit: "lean",
    art: "pen",
    firm: ["Reiher Füller", "Heron Pens"],
    line: ["Schreib heute nach Hause", "Write home today"],
    text: ["Die Feder, die nicht kleckst.", "The nib that does not blot."],
  },
  {
    kit: "key",
    art: "boot",
    firm: ["Wanderfreund Stiefel", "Hiker's Friend Boots"],
    line: ["Für den letzten Kilometer", "For the last kilometre"],
    text: ["Doppelte Sohle, eiserner Absatz.", "Double sole, iron heel."],
    price: "RM 24,50",
  },
  {
    kit: "black",
    art: "lamp",
    firm: ["Glühwurm Laternen", "Firefly Lanterns"],
    line: ["Licht, wo man es braucht", "Light where you need it"],
    text: ["Sturmfest. Mit Verdunkelungshaube.", "Stormproof. With a blackout hood."],
  },
];
const SOVIET: Advert[] = [
  {
    kit: "framed",
    art: "cup",
    firm: ["Чай «Самовар»", "Samovar Tea"],
    line: ["Горячий чай в любую погоду", "Hot tea in any weather"],
    text: ["Плитка на взвод. Спрашивайте в военторге.", "A brick for a platoon. Ask at the army shop."],
    price: "60 коп.",
  },
  {
    kit: "black",
    art: "pen",
    firm: ["Полевая почта", "Field Post"],
    line: ["Напиши домой сегодня", "Write home today"],
    text: ["Дома ждут.", "They are waiting at home."],
  },
  {
    kit: "key",
    art: "boot",
    firm: ["Сапоги «Верста»", "Verst Boots"],
    line: ["Для последней версты", "For the last mile"],
    text: ["Двойная подошва, железная подковка.", "Double sole, iron heel plate."],
    price: "24 руб.",
  },
  {
    kit: "lean",
    art: "coin",
    firm: ["Сберкасса", "Savings Bank"],
    line: ["Деньги целее в сберкассе", "Money is safer in the savings bank"],
    text: ["Вклад можно сделать и с фронта.", "You can pay in from the front as well."],
  },
  {
    kit: "star",
    art: "soap",
    firm: ["Мыло «Волна»", "Wave Soap"],
    line: ["Мылится и в холодной воде", "Lathers even in cold water"],
    text: ["Одного куска хватает на месяц.", "One cake lasts a month."],
    price: "2 руб.",
  },
  {
    kit: "framed",
    art: "wireless",
    firm: ["Радио «Эхо»", "Echo Radio"],
    line: ["Слушай последние известия", "Listen to the latest news"],
    text: ["Короткие и средние волны.", "Short and medium wave."],
  },
  {
    kit: "black",
    art: "lamp",
    firm: ["Фонарь «Светлячок»", "Firefly Lantern"],
    line: ["Свет там, где он нужен", "Light where it is needed"],
    text: ["Горит одиннадцать часов.", "Burns eleven hours."],
  },
];
const JAPANESE: Advert[] = [
  {
    kit: "rings",
    art: "eye",
    firm: ["月見目藥", "Moonview Eye Drops"],
    line: ["砂ぼこりの眼に", "For eyes full of dust"],
    text: ["朝夕一滴づつ。疲れ目、かすみ目に。", "One drop, morning and evening. For tired and misty eyes."],
    price: "二十錢",
  },
  {
    kit: "lean",
    art: "boot",
    firm: ["山猫靴墨", "Wildcat Boot Polish"],
    line: ["靴を長持ちさせる", "Makes boots last"],
    text: ["行軍の前に一塗り。", "One coat before a march."],
  },
  {
    kit: "band",
    firm: ["雁書萬年筆", "Wild Goose Pens"],
    line: ["今夜は家へ便りを", "Write home tonight"],
    text: ["インキ漏れなし。", "It does not leak ink."],
  },
  {
    kit: "star",
    art: "soap",
    firm: ["白浪石鹼", "White Wave Soap"],
    line: ["海水でも泡立つ", "Lathers even in sea water"],
    text: ["一個で一月もちます。", "One cake lasts a month."],
    price: "十錢",
  },
  {
    kit: "framed",
    art: "cup",
    firm: ["谷風茶", "Valley Wind Tea"],
    line: ["水筒にもよし", "Good in a canteen too"],
    text: ["全國茶店にあり。", "At tea shops everywhere."],
    price: "四十錢",
  },
  {
    kit: "key",
    art: "wireless",
    firm: ["木靈ラヂオ", "Echo Radio"],
    line: ["世界の聲を茶の間に", "The world's voices in your living room"],
    text: ["四球。電池は別賣。", "Four valves. Batteries sold separately."],
    price: "四十八圓",
  },
  {
    kit: "black",
    art: "lamp",
    firm: ["螢印ランプ", "Firefly Lamps"],
    line: ["風にも消えぬ", "No wind puts it out"],
    text: ["燈火管制用の笠つき。", "With a shade for the blackout."],
  },
];
const CHINESE: Advert[] = [
  {
    kit: "rings",
    art: "eye",
    firm: ["明月眼藥水", "Bright Moon Eye Drops"],
    line: ["風沙入眼，一滴即清", "Dust in the eye? One drop clears it"],
    text: ["早晚各一滴。各大藥房均有代售。", "One drop morning and night. At all good chemists."],
    price: "四角",
  },
  {
    kit: "key",
    art: "cup",
    firm: ["谷雨茶莊", "Grain Rain Tea House"],
    line: ["新茶到埠", "New tea has come in"],
    text: ["色香俱佳，歡迎試飲。", "Fine in colour and scent. Come and taste."],
    price: "八分",
  },
  {
    kit: "band",
    firm: ["鴻信金筆", "Swan Letter Gold Pens"],
    line: ["家書抵萬金", "A letter from home is worth ten thousand in gold"],
    text: ["書寫流利，永不漏水。", "Writes smoothly, never leaks."],
  },
  {
    kit: "black",
    art: "lamp",
    firm: ["長明油燈", "Everbright Oil Lamps"],
    line: ["省油耐用", "Saves oil, lasts long"],
    text: ["一杯油，燃十一小時。", "Eleven hours on a cup of oil."],
  },
  {
    kit: "lean",
    art: "boot",
    firm: ["千里鞋莊", "Thousand Mile Shoes"],
    line: ["千里之行，始於足下", "A journey of a thousand miles begins under your feet"],
    text: ["厚底布鞋，大小俱備。", "Cloth shoes with thick soles, in all sizes."],
  },
  {
    kit: "framed",
    art: "wireless",
    firm: ["遠聲收音機", "Far Voice Radio"],
    line: ["六管長短波", "Six valves, long and short wave"],
    text: ["歡迎試聽。", "Come and listen."],
    price: "$188",
  },
];
export const GOODS: Record<Style, Advert[]> = {
  british: BRITISH,
  american: AMERICAN,
  italian: ITALIAN,
  german: GERMAN,
  soviet: SOVIET,
  japanese: JAPANESE,
  chinese: CHINESE,
};

type Line = [firm: Words, line: Words, text: Words];
/** Adverts that only some weeks bring, by what is wrong. */
export type Needs = {
  /** A weak unit: under its name. */
  men: [line: Words, text: Words];
  /** A dump that is nearly empty of fuel, ammunition or stores. */
  thin: ((place: string) => Line)[];
  drivers: (idle: number, all: number) => Line;
  rain: Line;
  apply: string;
};
const ENGLISH: Needs = {
  men: [
    "Men wanted for the",
    "Good company, regular meals when they arrive, and much fresh air. Apply at any depot.",
  ],
  thin: [
    (p) => [
      "The Quarter\u00ADmaster",
      "Every drop counts",
      `Turn the engine off at halts. The dump near ${p} is nearly empty.`,
    ],
    (p) => [
      "The Ordnance Office",
      "Aim first",
      `Each shell came a long way. The dump near ${p} is nearly empty.`,
    ],
    (p) => [
      "The Catering Office",
      "Half a biscuit is a biscuit",
      `Bread is on its way to ${p}. So is the lorry that carries it.`,
    ],
  ],
  drivers: (idle, all) => [
    "Army Transport",
    "Can you drive?",
    `All but ${idle} of our ${all} lorries are on the road. Night work, no hills.`,
  ],
  rain: [
    "Dry & Son",
    "Ready for the weather",
    "Groundsheets, goggles and oilskins. Our shop is the one with a roof.",
  ],
  apply: "Apply",
};
const NEEDS: Partial<Record<Style, Needs>> = {
  italian: {
    men: [
      ["Si cercano uomini per", "Men wanted for"],
      [
        "Buona compagnia, pasti regolari quando arrivano, molta aria fresca.",
        "Good company, regular meals when they arrive, much fresh air.",
      ],
    ],
    thin: [
      (p) => [
        ["Ufficio Carburanti", "Fuel Office"],
        ["Ogni goccia conta", "Every drop counts"],
        [
          `Spegnete il motore a ogni sosta. Il deposito di ${p} è quasi vuoto.`,
          `Turn the engine off at every halt. The dump at ${p} is nearly empty.`,
        ],
      ],
      (p) => [
        ["Ufficio Munizioni", "Ammunition Office"],
        ["Prima si mira", "First you aim"],
        [`Il deposito di ${p} è quasi vuoto.`, `The dump at ${p} is nearly empty.`],
      ],
      (p) => [
        ["Ufficio Viveri", "Rations Office"],
        ["Mezza galletta è una galletta", "Half a biscuit is a biscuit"],
        [`A ${p} il pane è in viaggio.`, `At ${p} the bread is on its way.`],
      ],
    ],
    drivers: (idle, all) => [
      ["Autotrasporti Militari", "Army Transport"],
      ["Sapete guidare?", "Can you drive?"],
      [
        `Autocarri: ${all}. Fermi: ${idle}. Lavoro notturno, niente salite.`,
        `Lorries: ${all}. Idle: ${idle}. Night work, no hills.`,
      ],
    ],
    rain: [
      ["Ditta Asciutti & Figlio", "Dry & Son"],
      ["Pronti per ogni tempo", "Ready for any weather"],
      ["Teli, occhiali e mantelle impermeabili.", "Groundsheets, goggles and waterproof capes."],
    ],
    apply: "Subito",
  },
  german: {
    men: [
      ["Männer gesucht für", "Men wanted for"],
      [
        "Gute Kameradschaft, warmes Essen, wenn es kommt, viel frische Luft.",
        "Good company, warm food when it comes, much fresh air.",
      ],
    ],
    thin: [
      (p) => [
        ["Der Quartier\u00ADmeister", "The Quartermaster"],
        ["Jeder Tropfen zählt", "Every drop counts"],
        [
          `Bei jedem Halt Motor aus! Das Lager bei ${p} ist fast leer.`,
          `Engine off at every halt! The dump near ${p} is nearly empty.`,
        ],
      ],
      (p) => [
        ["Das Zeugamt", "The Ordnance Office"],
        ["Erst zielen", "Aim first"],
        [`Das Lager bei ${p} ist fast leer.`, `The dump near ${p} is nearly empty.`],
      ],
      (p) => [
        ["Das Proviantamt", "The Rations Office"],
        ["Ein halbes Brot ist auch ein Brot", "Half a loaf is a loaf too"],
        [`Der Nachschub für ${p} ist unterwegs.`, `Supplies for ${p} are on their way.`],
      ],
    ],
    drivers: (idle, all) => [
      ["Kraftfahrer gesucht", "Drivers wanted"],
      ["Führerschein? Sofort melden!", "A driving licence? Report at once!"],
      [
        `Von ${all} Lkw stehen nur ${idle}. Nachtarbeit, keine Berge.`,
        `Of ${all} lorries only ${idle} stand idle. Night work, no hills.`,
      ],
    ],
    rain: [
      ["Trocken & Sohn", "Dry & Son"],
      ["Bei jedem Wetter", "In any weather"],
      ["Zeltbahnen, Brillen, Regenmäntel.", "Tent sheets, goggles, raincoats."],
    ],
    apply: "Sofort",
  },
  soviet: {
    men: [
      ["Ждём пополнения:", "Awaiting new men:"],
      ["Хорошие товарищи, горячая каша, свежий воздух.", "Good comrades, hot porridge, fresh air."],
    ],
    thin: [
      (p) => [
        ["Служба горючего", "Fuel Service"],
        ["Каждая капля на счету", "Every drop counts"],
        [
          `Глуши мотор на стоянке. Склад (${p}) почти пуст.`,
          `Engine off when you stop. The dump (${p}) is nearly empty.`,
        ],
      ],
      (p) => [
        ["Артснабжение", "Ordnance Supply"],
        ["Сначала целься", "Aim first"],
        [`Береги патроны. Склад (${p}) почти пуст.`, `Save your rounds. The dump (${p}) is nearly empty.`],
      ],
      (p) => [
        ["Полевая кухня", "Field Kitchen"],
        ["Полсухаря — тоже сухарь", "Half a rusk is still a rusk"],
        [`Хлеб уже в пути. Склад: ${p}.`, `The bread is on its way. Dump: ${p}.`],
      ],
    ],
    drivers: (idle, all) => [
      ["Нужны шофёры", "Drivers wanted"],
      ["Умеешь водить?", "Can you drive?"],
      [`Машин: ${all}. Свободных: ${idle}. Работа ночная.`, `Lorries: ${all}. Free: ${idle}. Night work.`],
    ],
    rain: [
      ["Военторг", "Army Shop"],
      ["В любую погоду", "In any weather"],
      ["Плащ-палатки и портянки.", "Cape-tents and foot cloths."],
    ],
    apply: "Срочно",
  },
  japanese: {
    men: [
      ["補充兵を待つ", "Awaiting new men"],
      ["よき戰友、温かき飯、新鮮なる空氣。", "Good comrades, warm rice, fresh air."],
    ],
    thin: [
      (p) => [
        ["燃料節約", "Save fuel"],
        ["一滴も大切に", "Every drop is precious"],
        [
          `停車の際は機關を止めよ。${p}の燃料殘り僅か。`,
          `Stop the engine when you halt. Little fuel is left at ${p}.`,
        ],
      ],
      (p) => [
        ["彈藥節約", "Save ammunition"],
        ["先づ狙へ", "First, aim"],
        [`${p}の彈藥殘り僅か。`, `Little ammunition is left at ${p}.`],
      ],
      (p) => [
        ["糧食節約", "Save rations"],
        ["乾パン半分も乾パン", "Half a biscuit is a biscuit"],
        [`${p}への糧食は輸送中。`, `Rations for ${p} are on the way.`],
      ],
    ],
    drivers: (idle, all) => [
      ["運轉手募集", "Drivers wanted"],
      ["車を動かせる方", "Can you drive?"],
      [`總數${all}臺、空車${idle}臺。夜間勤務。`, `${all} lorries in all, ${idle} free. Night work.`],
    ],
    rain: [
      ["雨衣と天幕", "Raincoats and tents"],
      ["どんな天氣にも", "For any weather"],
      ["軍裝店にあり。", "At the military outfitter's."],
    ],
    apply: "至急",
  },
  chinese: {
    men: [
      ["招募新兵", "Recruits wanted"],
      ["同袍情深，熱飯可期。", "True comrades, and hot rice to hope for."],
    ],
    thin: [
      (p) => [
        ["節省汽油", "Save petrol"],
        ["一滴汽油一滴血", "A drop of petrol is a drop of blood"],
        [`停車熄火。${p}存油無多。`, `Engine off when you stop. Little petrol is left at ${p}.`],
      ],
      (p) => [
        ["節省彈藥", "Save ammunition"],
        ["瞄準再放", "Aim, then fire"],
        [`${p}存彈無多。`, `Little ammunition is left at ${p}.`],
      ],
      (p) => [
        ["節省糧食", "Save food"],
        ["半碗飯也是飯", "Half a bowl of rice is still rice"],
        [`運往${p}之糧，已在途中。`, `Food for ${p} is on its way.`],
      ],
    ],
    drivers: (idle, all) => [
      ["招請司機", "Drivers wanted"],
      ["你會開車嗎？", "Can you drive?"],
      [`共有卡車${all}輛，空車${idle}輛。夜間工作。`, `${all} lorries in all, ${idle} free. Night work.`],
    ],
    rain: [
      ["晴雨傘莊", "Rain or Shine Umbrellas"],
      ["風雨無阻", "Wind and rain stop nobody"],
      ["油布雨衣，紙傘布傘。", "Oilcloth coats, umbrellas of paper and cloth."],
    ],
    apply: "從速",
  },
};
export const needs = (style: Style) => NEEDS[style] ?? ENGLISH;

type Small = [what: Words, text: Words];
const SMALL: Small[] = [
  ["Watchmaker", "Sand removed while you wait."],
  ["Lessons", "The accordion in ten evenings. The neighbours have agreed."],
  ["Wanted", "Bicycle, any age, both wheels."],
  ["Exchange", "Two pairs of socks for one good book."],
  ["Laundry", "Back in three days, or in the next town."],
  ["Dentist", "Tuesdays. Bring a friend."],
];
const SMALLS: Partial<Record<Style, Small[]>> = {
  italian: [
    [
      ["Orologiaio", "Watchmaker"],
      ["Si toglie la sabbia, si attende.", "Sand removed while you wait."],
    ],
    [
      ["Cercasi", "Wanted"],
      ["Bicicletta, anche vecchia, con due ruote.", "Bicycle, even an old one, with two wheels."],
    ],
    [
      ["Lezioni", "Lessons"],
      ["Fisarmonica in dieci sere.", "The accordion in ten evenings."],
    ],
    [
      ["Lavanderia", "Laundry"],
      ["Pronto in tre giorni.", "Ready in three days."],
    ],
    [
      ["Parrucchiere", "Barber"],
      ["Ottima posizione, all'ombra.", "Excellent position, in the shade."],
    ],
  ],
  german: [
    [
      ["Uhrmacher", "Watchmaker"],
      ["Entsandung in einer Stunde.", "Sand removed in an hour."],
    ],
    [
      ["Suche", "Wanted"],
      ["Fahrrad, auch alt, mit beiden Rädern.", "Bicycle, even an old one, with both wheels."],
    ],
    [
      ["Unterricht", "Lessons"],
      ["Akkordeon in zehn Abenden.", "The accordion in ten evenings."],
    ],
    [
      ["Wäscherei", "Laundry"],
      ["In drei Tagen, oder in der nächsten Stadt.", "In three days, or in the next town."],
    ],
    [
      ["Zahnarzt", "Dentist"],
      ["Dienstags. Keine Angst.", "Tuesdays. Do not be afraid."],
    ],
  ],
  soviet: [
    [
      ["Часовщик", "Watchmaker"],
      ["Починка за один час.", "Repairs in one hour."],
    ],
    [
      ["Баня", "Bathhouse"],
      ["По субботам. Веник свой.", "On Saturdays. Bring your own birch twigs."],
    ],
    [
      ["Меняю", "Exchange"],
      ["Две пары портянок на хорошую книгу.", "Two pairs of foot cloths for a good book."],
    ],
    [
      ["Кино", "Film"],
      ["В девять вечера, если не помешают.", "At nine in the evening, if nobody interrupts."],
    ],
    [
      ["Сапожник", "Cobbler"],
      ["Подбивка в тот же день.", "Heels done the same day."],
    ],
  ],
  japanese: [
    [
      ["時計修繕", "Watch repairs"],
      ["即日。", "The same day."],
    ],
    [
      ["求む", "Wanted"],
      ["中古自轉車。", "A used bicycle."],
    ],
    [
      ["教授", "Lessons"],
      ["尺八、十夜にて。", "The bamboo flute in ten evenings."],
    ],
    [
      ["洗濯", "Laundry"],
      ["三日にて仕上ぐ。", "Finished in three days."],
    ],
    [
      ["齒科", "Dentist"],
      ["火曜日。", "Tuesdays."],
    ],
  ],
  chinese: [
    [
      ["修理鐘錶", "Watch repairs"],
      ["立等可取。", "Done while you wait."],
    ],
    [
      ["徵求", "Wanted"],
      ["舊腳踏車一輛。", "One old bicycle."],
    ],
    [
      ["教授胡琴", "Lessons"],
      ["十晚學成。", "The fiddle in ten evenings."],
    ],
    [
      ["洗衣", "Laundry"],
      ["三日交貨。", "Back in three days."],
    ],
    [
      ["牙醫", "Dentist"],
      ["逢星期二。", "Every Tuesday."],
    ],
  ],
};
/** Three lines of small print, others each week. */
export function smalls(style: Style, number: number): Small[] {
  const all = SMALLS[style] ?? SMALL;
  return [0, 1, 2].map((i) => all[(number * 2 + i) % all.length]);
}
