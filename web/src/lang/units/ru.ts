import { type Tongue, digits, parts } from "./names.ts";

const RUSSIAN: Tongue = {
  lang: "ru",
  write: digits,
  group: parts("танки", "пехота", "артиллерия", "разведка"),
  books: {
    soviet: {
      whole: {
        "Yartsevo Group": "Ярцевская группа",
        "10th Army, second formation": "10-я армия второго формирования",
        "Dolin's Ski Brigade": "Лыжная бригада Долина",
        "35th Guards Air Assault Brigade": "35-я гвардейская десантно-штурмовая бригада",
        "Dummy tanks": "макеты танков",
      },
      kinds: {
        Army: "#-я армия",
        "Shock Army": "#-я ударная армия",
        "Mechanized Corps": "#-й механизированный корпус",
        "Tank Corps": "#-й танковый корпус",
        "Rifle Corps": "#-й стрелковый корпус",
        "Guards Rifle Corps": "#-й гвардейский стрелковый корпус",
        "Rifle Division": "#-я стрелковая дивизия",
        "Motor Rifle Division": "#-я мотострелковая дивизия",
        "Mountain Rifle Division": "#-я горнострелковая дивизия",
        "Heavy Tank Brigade": "#-я тяжёлая танковая бригада",
        "Light Tank Brigade": "#-я легкотанковая бригада",
        "Guards Motor Rifle Division": "#-я гвардейская мотострелковая дивизия",
        "Guards Tank Division": "#-я гвардейская танковая дивизия",
        "Tank Division": "#-я танковая дивизия",
        "Guards Artillery Brigade": "#-я гвардейская артиллерийская бригада",
        "Motor Rifle Brigade": "#-я мотострелковая бригада",
        "Guards Motor Rifle Brigade": "#-я гвардейская мотострелковая бригада",
        "Motor Rifle Regiment": "#-й мотострелковый полк",
        "Guards Airborne Division": "#-я гвардейская воздушно-десантная дивизия",
        "Guards Parachute Regiment": "#-й гвардейский парашютно-десантный полк",
        "Guards Air Assault Brigade": "#-я гвардейская десантно-штурмовая бригада",
        "Special Forces Brigade": "#-я бригада специального назначения",
      },
    },
  },
};
export default RUSSIAN;
