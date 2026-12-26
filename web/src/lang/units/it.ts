import { type Tongue, digits, parts } from "./names.ts";

const ITALIAN: Tongue = {
  lang: "it",
  write: digits,
  group: parts("carri", "fanteria", "artiglieria", "esplorante"),
  books: {
    italian: {
      whole: {
        "Ariete Division": "132ª Divisione corazzata “Ariete”",
        "Littorio Division": "133ª Divisione corazzata “Littorio”",
        "Trieste Division": "101ª Divisione motorizzata “Trieste”",
        "Trento Division": "102ª Divisione motorizzata “Trento”",
        "Bologna Division": "25ª Divisione fanteria “Bologna”",
        "Brescia Division": "27ª Divisione fanteria “Brescia”",
        "Folgore Division": "185ª Divisione paracadutisti “Folgore”",
        "Pavia Division": "17ª Divisione fanteria “Pavia”",
        "Pistoia Division": "16ª Divisione fanteria “Pistoia”",
        "Savona Division": "55ª Divisione fanteria “Savona”",
        "Sirte Division": "61ª Divisione fanteria “Sirte”",
        "Sabratha Division": "60ª Divisione fanteria “Sabratha”",
        "Cirene Division": "63ª Divisione fanteria “Cirene”",
        "Catanzaro Division": "64ª Divisione fanteria “Catanzaro”",
        "Marmarica Division": "62ª Divisione fanteria “Marmarica”",
        "Young Fascists Division": "136ª Divisione corazzata “Giovani Fascisti”",
        "Maletti Group": "Raggruppamento Maletti",
        "Babini Armoured Brigade": "Brigata corazzata speciale “Babini”",
        "62nd Trento Regiment": "62º Reggimento fanteria “Sicilia”",
        "Tobruk Garrison": "Presidio di Tobruch",
        "Dummy tanks": "finti carri armati",
      },
      kinds: {
        "Libyan Division": "#ª Divisione libica",
        "Blackshirt Division": "#ª Divisione CC.NN.",
        "Bersaglieri Regiment": "#º Reggimento bersaglieri",
      },
    },
  },
};
export default ITALIAN;
