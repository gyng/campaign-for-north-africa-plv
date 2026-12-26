import ITALIAN from "../units/it.ts";
import { units } from "../units/names.ts";
import { type Press, from } from "./press.ts";

const OWN = ITALIAN.books.italian;
/** Papers left out the number and what kind of division it was. */
const brief = (name: (english: string) => string) => (english: string) =>
  name(english).replace(/^\d+ª Divisione [a-z]+ “(.+)”$/, "Divisione $1");
const PRESS: Press = {
  heads: {
    town: {
      good: [(p) => `${p} è nostra`, (p) => `Conquistata ${p}`, (p) => `Le nostre truppe a ${p}`],
      bad: [(p) => `${p} evacuata`, (p) => `Le nostre truppe lasciano ${p}`, (p) => `Il nemico a ${p}`],
      plain: [(p) => `${p} cambia mano`],
    },
    surrendered: {
      good: [(p) => `Il nemico depone le armi: ${p}`],
      bad: [(_, w) => `Nessuna notizia: ${w}`],
      plain: [(p) => `Resa presso ${p}`],
    },
    destroyed: {
      good: [(p) => `Reparto nemico distrutto presso ${p}`],
      bad: [(_, w) => `Gravi perdite: ${w}`],
      plain: [(p) => `Un reparto distrutto presso ${p}`],
    },
    raid: { good: [(p) => `Colpo di mano presso ${p}`], bad: [(p) => `Incendi presso ${p}`] },
    dumpTaken: {
      good: [(p) => `Catturati depositi nemici: ${p}`],
      bad: [(p) => `Perduti materiali presso ${p}`],
    },
    fleet: { good: [(p) => `Le nostre navi battono ${p}`], bad: [(p) => `${p} bombardata dal mare`] },
    freed: { good: [(p) => `Prigionieri liberi presso ${p}`], bad: [(p) => `Evasione presso ${p}`] },
    arrived: { good: [(_, w) => `Al fronte: ${w}`], plain: [(_, w) => `In arrivo: ${w}`] },
    mines: {
      good: [(p) => `Le mine fermano il nemico: ${p}`],
      bad: [(p) => `Campo minato presso ${p}`],
    },
    portHit: { good: [(p) => `Bombe su ${p}`], bad: [(p) => `Bombardata ${p}`] },
    retreat: {
      good: [(p) => `Il nemico ripiega presso ${p}`],
      bad: [(p) => `Linea spostata presso ${p}`],
    },
    rearmed: { good: [(_, w) => `Nuovi carri: ${w}`], plain: [(_, w) => `Nuovi carri: ${w}`] },
    fight: { plain: [(p) => `Si combatte presso ${p}`, (p) => `La battaglia di ${p}`] },
  },
  tells: {
    town: {
      good: [(p) => `Le nostre truppe hanno occupato ${p}.`],
      bad: [(p) => `Le nostre truppe hanno lasciato ${p}.`],
      plain: [(p) => `${p} ha un nuovo comandante.`],
    },
    surrendered: {
      good: [(p, w) => `Si è arreso presso ${p}: ${w}.`],
      bad: [(p, w) => `Presso ${p} ha cessato la resistenza: ${w}.`],
      plain: [(p, w) => `Resa presso ${p}: ${w}.`],
    },
    destroyed: {
      good: [(p, w) => `Distrutto presso ${p}: ${w}.`],
      bad: [(p, w) => `Non ha più uomini, presso ${p}: ${w}.`],
      plain: [(p, w) => `Distrutto presso ${p}: ${w}.`],
    },
    raid: {
      good: [(p) => `I nostri incursori hanno colpito nella notte presso ${p}.`],
      bad: [(p) => `Incursori nemici hanno colpito nella notte presso ${p}.`],
    },
    dumpTaken: {
      good: [(p) => `Un deposito nemico presso ${p} è nelle nostre mani.`],
      bad: [(p) => `Un nostro deposito presso ${p} è in mano al nemico.`],
    },
    fleet: {
      good: [(p) => `Le nostre navi da guerra battono la costa presso ${p}.`],
      bad: [(p) => `Navi nemiche battono la costa presso ${p}.`],
    },
    freed: {
      good: [(p) => `Nostri prigionieri sono fuggiti presso ${p}. Torneranno a combattere.`],
      bad: [(p) => `Prigionieri nemici sono fuggiti presso ${p}.`],
    },
    arrived: { plain: [(p, w) => `È in arrivo nella zona di ${p}: ${w}.`] },
    mines: { plain: [(p, w) => `Finito in un campo minato presso ${p}: ${w}.`] },
    portHit: { plain: [(p) => `Bombardieri sul porto di ${p}.`] },
    retreat: { plain: [(p, w) => `Ripiega presso ${p}: ${w}.`] },
    rearmed: { plain: [(p, w) => `Presso ${p} ha ricevuto nuovi carri armati: ${w}.`] },
  },
  adds: {
    good: [
      "Il Comando è soddisfatto, e lo dice in una riga.",
      "Gli uomini chiedono pasta e ricevono un telegramma.",
      "Il nostro inviato non ha potuto avvicinarsi di più.",
    ],
    bad: [
      "Il movimento è avvenuto in perfetto ordine, dice il Comando.",
      "Il Comando la chiama una linea più corta.",
      "Al nostro inviato è stato chiesto di omettere il resto.",
    ],
  },
  town: from({
    Benghazi: "Bengasi",
    Tobruk: "Tobruch",
    Cyrene: "Cirene",
    Derna: "Derna",
    Gazala: "Ain el Gazala",
    Sollum: "Sollum",
    "Sidi Barrani": "Sidi el Barrani",
    "Mersa Matruh": "Marsa Matruh",
    "Mersa Brega": "Marsa Brega",
    "Fort Capuzzo": "Ridotta Capuzzo",
    "Fort Maddalena": "Ridotta Maddalena",
    Jarabub: "Giarabub",
    Jalo: "Gialo",
    "Bir Hacheim": "Bir Hacheim",
    "El Agheila": "El Agheila",
    Alexandria: "Alessandria",
    Cairo: "Il Cairo",
  }),
  unit: brief(
    units(
      {
        whole: {
          ...OWN.whole,
          "Schwerin Group": "Gruppo Schwerin",
          "Ramcke Parachute Brigade": "Brigata paracadutisti Ramcke",
          "5th Light, later 21st Panzer Division": "5ª Divisione leggera, poi 21ª corazzata",
          "Bardia Garrison": "Presidio di Bardia",
          "Halfaya Garrison": "Presidio di Halfaya",
          "Matruh Garrison": "Presidio di Matruh",
          "Carpathian Brigade": "Brigata dei Carpazi",
          "Selby Force": "Colonna Selby",
          "Rear Guard": "Retroguardia",
          "King's Dragoon Guards": "King's Dragoon Guards",
          "An enemy unit": "un reparto nemico",
        },
        kinds: {
          ...OWN.kinds,
          Division: "#ª Divisione",
          "Panzer Division": "#ª Divisione corazzata",
          "Light Division": "#ª Divisione leggera",
          "Armoured Division": "#ª Divisione corazzata britannica",
          "Australian Division": "#ª Divisione australiana",
          "Indian Division": "#ª Divisione indiana",
          "South African Division": "#ª Divisione sudafricana",
          "New Zealand Division": "#ª Divisione neozelandese",
          "Highland Division": "#ª Divisione Highland",
          "Armoured Brigade": "#ª Brigata corazzata",
          "Light Armoured Brigade": "#ª Brigata corazzata leggera",
          "Motor Brigade": "#ª Brigata motorizzata",
          "Indian Motor Brigade": "#ª Brigata motorizzata indiana",
          "Army Tank Brigade": "#ª Brigata carri d'armata",
          "Infantry Brigade": "#ª Brigata di fanteria",
          "Guards Brigade": "#ª Brigata Guardie",
          "Indian Brigade": "#ª Brigata indiana",
          "Australian Brigade": "#ª Brigata australiana",
          "South African Brigade": "#ª Brigata sudafricana",
          "New Zealand Brigade": "#ª Brigata neozelandese",
          "Free French Brigade": "#ª Brigata della Francia Libera",
          "Support Group": "#º Gruppo di supporto",
          Reconnaissance: "#º Gruppo esplorante",
          "Machine Gun Battalion": "#º Battaglione mitraglieri",
          "Rifle Regiment": "#º Reggimento fucilieri",
          "Royal Tank Regiment": "#º Reggimento carri britannico",
          Hussars: "#º Ussari",
        },
      },
      ITALIAN,
    ),
  ),
  crew: (names, more) => (more ? `${names.join(", ")} e altri ${more}` : names.join(" e ")),
  battle: (a, b, [x, y], long) =>
    `All'attacco: ${a}. In difesa: ${b}. ${["Dopo un breve scontro", "Dopo aspri combattimenti", "Dopo lunghi combattimenti"][long]} gli attaccanti hanno perduto il ${x} per cento, i difensori il ${y}.`,
  day: (d) => d.toLocaleDateString("it", { day: "numeric", month: "long", timeZone: "UTC" }),
  sums: {
    taken: "Città prese",
    lost: "Città perdute",
    theirs: "Reparti nemici distrutti",
    ours: "Reparti nostri perduti",
    towns: "Città passate di mano",
    units: "Reparti perduti dalle due parti",
    fights: "Combattimenti",
  },
  skies: ["Sereno, dice chi non cammina.", "Caldo torrido.", "Tempesta di sabbia.", "Pioggia."],
  map: (p) => `Il fronte presso ${p}. Il tratteggio indica il terreno in mano al nemico.`,
  photo: (p, by, who) =>
    `${who ? `${who}, presso` : "Presso"} ${p}. ${{ reader: "Fotografia di un lettore.", air: "Fotografia aerea.", map: "La carta al quartier generale.", ground: "Fotografia del nostro inviato." }[by]}`,
  early: "prima edizione",
  foot: "Le notizie dall'estero sono autentiche, di quei giorni.",
};
export default PRESS;
