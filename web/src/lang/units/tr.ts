import { type Tongue, digits, parts } from "./names.ts";

const TURKISH: Tongue = {
  lang: "tr",
  write: digits,
  group: parts("tank", "piyade", "topçu", "keşif"),
  books: { turkish: { whole: { "1st Turkish Brigade": "1. Türk Tugayı", "Dummy tanks": "Sahte tanklar" } } },
};
export default TURKISH;
