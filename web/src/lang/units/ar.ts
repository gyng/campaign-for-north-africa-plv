import { type Tongue, digits, parts } from "./names.ts";

const ARABIC: Tongue = {
  lang: "ar",
  write: digits,
  group: parts("دبابات", "مشاة", "مدفعية", "استطلاع"),
  books: {
    iraqi: {
      whole: {
        "Commando Battalion": "كتيبة المغاوير",
        "Tawakalna Division": "فرقة توكلنا على الله",
        "Medina Division": "فرقة المدينة المنورة",
        "Hammurabi Division": "فرقة حمورابي",
        "Nebuchadnezzar Division": "فرقة نبوخذ نصر",
        "Adnan Division": "فرقة عدنان",
        "Al Faw Division": "فرقة الفاو",
        "As Saiqa Division": "فرقة الصاعقة",
        "Dummy tanks": "دبابات وهمية",
      },
      kinds: {
        "Infantry Division": "الفرقة # مشاة",
        "Armoured Division": "الفرقة # مدرعة",
        "Mechanized Division": "الفرقة # آلية",
      },
    },
    egyptian: {
      whole: {
        "3rd Mechanized Division": "الفرقة الثالثة مشاة ميكانيكية",
        "4th Armoured Division": "الفرقة الرابعة المدرعة",
        "Dummy tanks": "دبابات وهمية",
      },
    },
    syrian: {
      whole: { "9th Armoured Division": "الفرقة التاسعة المدرعة", "Dummy tanks": "دبابات وهمية" },
    },
    saudi: {
      whole: {
        "20th Mechanized Brigade": "اللواء العشرون مشاة ميكانيكي",
        "Force Omar": "قوة عمر",
        "Force Othman": "قوة عثمان",
        "Dummy tanks": "دبابات وهمية",
      },
    },
    kuwaiti: {
      whole: { "35th Kuwaiti Armoured Brigade": "اللواء المدرع 35", "Dummy tanks": "دبابات وهمية" },
    },
  },
};
export default ARABIC;
