import { type Tongue, digits, parts } from "./names.ts";

const POLISH: Tongue = {
  lang: "pl",
  write: digits,
  group: parts("czołgi", "piechota", "artyleria", "rozpoznanie"),
  books: {
    polish: {
      whole: {
        "Carpathian Brigade": "Samodzielna Brygada Strzelców Karpackich",
        "1st Carpathian Brigade": "1 Brygada Strzelców Karpackich",
        "2nd Carpathian Brigade": "2 Brygada Strzelców Karpackich",
        "5th Wilno Brigade": "5 Wileńska Brygada Piechoty",
        "6th Lwow Brigade": "6 Lwowska Brygada Piechoty",
        "2nd Polish Armoured Brigade": "2 Brygada Pancerna",
        "Polish Corps artillery": "Artyleria 2 Korpusu Polskiego",
        "Polish 1st Parachute Brigade": "1 Samodzielna Brygada Spadochronowa",
        "1st Polish Armoured Division": "1 Dywizja Pancerna",
        "Dummy tanks": "Makiety czołgów",
      },
    },
  },
};
export default POLISH;
