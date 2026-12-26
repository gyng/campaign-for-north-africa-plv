import { type Tongue, digits, parts } from "./names.ts";

const FINNISH: Tongue = {
  lang: "fi",
  write: digits,
  group: parts("panssarit", "jalkaväki", "tykistö", "tiedustelu"),
  books: {
    finnish: {
      whole: {
        "Uusikirkko Group": "Uudenkirkon ryhmä",
        "Muolaa Group": "Muolaan ryhmä",
        "Rautu Group": "Raudun ryhmä",
        "Cavalry Brigade": "Ratsuväkiprikaati",
        "Coast Group": "Rannikkoryhmä",
        "Ladoga Coast Defence": "Laatokan meripuolustus",
        "Räsänen's Detachment": "Osasto Räsänen",
        // It was called after a letter, and not after Colonel Ekholm.
        "Ekholm's Detachment": "Osasto A",
        "Infantry Regiment 16": "Jalkaväkirykmentti 16",
        "Infantry Regiment 64": "Jalkaväkirykmentti 64",
        "Infantry Regiment 65": "Jalkaväkirykmentti 65",
        "Independent Battalion 15": "Erillinen pataljoona 15",
        "Brigade Vuokko": "Prikaati Vuokko",
        "Dummy tanks": "Valepanssarivaunut",
      },
      kinds: { Division: "#. divisioona", "Tank Company": "#. panssarikomppania" },
    },
  },
};
export default FINNISH;
