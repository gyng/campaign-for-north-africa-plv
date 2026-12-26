import { type Tongue, digits, parts } from "./names.ts";

const DUTCH: Tongue = {
  lang: "nl",
  write: digits,
  group: parts("tanks", "infanterie", "artillerie", "verkenning"),
  books: {
    dutch: { whole: { "Princess Irene Brigade": "Prinses Irene Brigade", "Dummy tanks": "Namaaktanks" } },
  },
};
export default DUTCH;
