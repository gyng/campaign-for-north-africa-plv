// The names of units in the language of their own army, one file for each language. The newspapers use the same lists and
// add what they call the enemy. `data/native.ts` loads them for the page.
export type Names = Record<string, string>;
/** Whole names, and what follows a number: "Panzer Division" with "#." for the number. */
export type Book = { whole?: Names; kinds?: Names };
export type Tongue = {
  /** For the browser, which picks letters by it. */
  lang: string;
  write: (n: number, own: string) => string;
  /** A part of a unit: "Armour", "Infantry", "Guns" or "Recon". */
  group: (part: string, name: string) => string;
  /** By the nation in units.toml. */
  books: Record<string, Book>;
};
const DIGITS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100 };
const roman = (t: string) =>
  [...t].reduce((n, c, i) => n + (DIGITS[c] < (DIGITS[t[i + 1]] ?? 0) ? -DIGITS[c] : DIGITS[c]), 0);

/** Turns our name into another. One that is not in the book stays as it is. */
export function units({ whole = {}, kinds = {} }: Book, { write, group }: Pick<Tongue, "write" | "group">) {
  const unit = (name: string): string => {
    if (whole[name]) return whole[name];
    const part = /^(.+) group, (.+)$/.exec(name);
    if (part) return group(part[1], unit(part[2]));
    const [, digits, latin, kind] =
      /^(?:ROK |ARVN )?(?:(\d+)(?:st|nd|rd|th)|([IVXLC]+)) (.+)$/.exec(name) ?? [];
    if (!kind || !kinds[kind]) return name;
    return kinds[kind].replace("#", write(digits ? Number(digits) : roman(latin), latin ?? digits));
  };
  return unit;
}
export const digits = (n: number) => String(n);
/** "21. Panzer-Division (Panzer)". */
export const parts = (armour: string, infantry: string, guns: string, recon: string) => {
  const own: Names = { Armour: armour, Infantry: infantry, Guns: guns, Recon: recon };
  return (part: string, name: string) => `${name} (${own[part] ?? part})`;
};

const NUMERALS = "〇一二三四五六七八九";
/** Chinese: 第六, 第二十六, 第二〇〇. */
export function numeral(n: number) {
  if (n > 99) return [...String(n)].map((d) => NUMERALS[Number(d)]).join("");
  const [tens, ones] = [Math.floor(n / 10), n % 10];
  return `${tens > 1 ? NUMERALS[tens] : ""}${tens ? "十" : ""}${ones || !tens ? NUMERALS[ones] : ""}`;
}
/** Japanese armies counted in hundreds: 第百一, 第二百十四. */
export function hundreds(n: number) {
  const [many, rest] = [Math.floor(n / 100), n % 100];
  return `${many > 1 ? NUMERALS[many] : ""}${many ? "百" : ""}${rest || !many ? numeral(rest) : ""}`;
}
