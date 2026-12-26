import { type Tongue, digits, parts } from "./names.ts";

const FRENCH: Tongue = {
  lang: "fr",
  write: digits,
  group: parts("chars", "infanterie", "artillerie", "reconnaissance"),
  books: {
    french: {
      whole: {
        "1st Free French Brigade": "1re brigade française libre",
        "1st Free French Division": "1re division française libre",
        "67th African Artillery": "67e régiment d’artillerie d’Afrique",
        "Moroccan Goums": "Goums marocains",
        "Tanks of the French Corps": "Chars du corps expéditionnaire français",
        "French Corps artillery": "Artillerie du corps expéditionnaire français",
        "Division Daguet": "Division Daguet",
        "2nd French Armoured Division": "2e division blindée",
        "French II Corps": "2e corps d’armée",
        "Dummy tanks": "Faux chars",
      },
      kinds: {
        "Algerian Tirailleurs": "#e régiment de tirailleurs algériens",
        "Tunisian Tirailleurs": "#e régiment de tirailleurs tunisiens",
        "Moroccan Tirailleurs": "#e régiment de tirailleurs marocains",
      },
    },
    canadian: { whole: { "Royal 22e Regiment": "Royal 22e Régiment" } },
  },
};
export default FRENCH;
