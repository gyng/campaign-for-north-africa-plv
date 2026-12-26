import { type Tongue, digits, parts } from "./names.ts";

const GREEK: Tongue = {
  lang: "el",
  write: digits,
  group: parts("άρματα", "πεζικό", "πυροβολικό", "αναγνώριση"),
  books: {
    greek: {
      whole: {
        "Gendarmerie School": "Σχολή Οπλιτών Χωροφυλακής",
        // The recruits' depot at Heraklion.
        "Greek Garrison Battalion": "Έμπεδο Ηρακλείου",
        "Dummy tanks": "Ψεύτικα άρματα",
      },
      kinds: { "Greek Regiment": "#ο Σύνταγμα Πεζικού" },
    },
  },
};
export default GREEK;
