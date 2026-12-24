// The signs that each army's own staffs drew, as strokes in a square of 100. The counters and the small icons share them.
// Drawn anew after the wartime manuals:
// - German: "German Military Symbols", US War Department, January 1944, with the older signs beside the current ones.
// - British: Field Service Pocket Book, Part I, Pamphlet No. 6A, "Conventional Military Symbols", July 1943.
// - Japanese: TM-E 30-480, chapter XII, after the Japanese Field Service Regulations of August 1940.
// - American: FM 21-30, October 1943. These are the boxes that NATO took over.
// - Soviet: "Handbook on USSR Military Forces", TM 30-430, chapter XII, October 1946.
import type { Face } from "./face.ts";

export type Stroke = { d: string; solid?: boolean };
type Arm = Face["symbol"];
type Style = "box" | "german" | "british" | "japanese" | "soviet";

/** Whose signs a nation's units wear. We found no Italian, Polish, Chinese, Korean, Turkish or Vietnamese manual, so those borrow from an ally. */
const STAFF: Record<string, Style> = {
  german: "german",
  italian: "german",
  commonwealth: "british",
  british: "british",
  polish: "british",
  japanese: "japanese",
  american: "box",
  chinese: "box",
  soviet: "soviet",
  northkorean: "soviet",
  northvietnamese: "soviet",
  southvietnamese: "box",
  southkorean: "box",
  turkish: "box",
};

/** What stands in a box. */
export type Part = "slash" | "back" | "middle" | "oval" | "dot";
const BOX: Record<Arm, Part[]> = {
  armour: ["oval"],
  recon: ["slash"],
  foot: ["slash", "back"],
  motor: ["slash", "back", "middle"],
  guns: ["dot"],
};
/** In 1943 trucks were only a note beside the box, and cavalry in vehicles had the oval of armour too. */
const BOX_1943 = { ...BOX, motor: BOX.foot, recon: ["slash", "oval"] as Part[] };

const line = (d: string): Stroke => ({ d });
const solid = (d: string): Stroke => ({ d, solid: true });
const ring = (x: number, y: number, r: number) =>
  line(`M${x - r} ${y}a${r} ${r} 0 1 0 ${r * 2} 0a${r} ${r} 0 1 0 ${-r * 2} 0Z`);

/** A headquarters flag on its pole. The flag tells the size, and the arm stands at the foot. */
function german(arm: Arm, size: string): Stroke[] {
  // A ring and a ribbon on top mark the parts of a panzer division.
  const part = !size.startsWith("XX") && (arm === "armour" || arm === "recon");
  const y = part ? 20 : 8;
  const flag =
    size === "XXXX"
      ? [
          line(`M34 ${y}H84V${y + 46}H34Z`),
          solid(`M34 ${y}H59V${y + 23}H34Z`),
          solid(`M59 ${y + 23}H84V${y + 46}H59Z`),
        ]
      : size === "XXX"
        ? [
            line(`M34 ${y}H84V${y + 46}H34Z`),
            solid(`M34 ${y}H84L59 ${y + 23}Z`),
            solid(`M34 ${y + 46}H84L59 ${y + 23}Z`),
          ]
        : size === "XX"
          ? [
              line(`M34 ${y}L92 ${y + 23}L34 ${y + 46}`),
              solid(`M34 ${y}L92 ${y + 23}L34 ${y + 15}Z`),
              solid(`M34 ${y + 46}L92 ${y + 23}L34 ${y + 31}Z`),
            ]
          : size === "X"
            ? [line(`M34 ${y}L90 ${y + 21}L34 ${y + 42}M34 ${y + 21}H90`)]
            : size === "III"
              ? [solid(`M34 ${y}H78V${y + 36}H34Z`)]
              : [solid(`M34 ${y}L82 ${y + 19}L34 ${y + 38}Z`)];
  const foot: Record<Arm, Stroke[]> = {
    foot: [line(`M34 ${y}V96`)],
    armour: [line(`M34 ${y}V72M8 72H48L62 94H22Z`)],
    motor: [line(`M34 ${y}V96`), ring(24, 80, 9), ring(44, 80, 9)],
    guns: [line(`M34 ${y}V97M20 70V90M48 70V90`)],
    recon: [line(`M34 ${y}V74M6 95C6 84 16 80 26 80C30 69 54 68 60 80V95Z`)],
  };
  const top = part ? [ring(34, 12, 7), line("M42 12q6-7 12 0t12 0")] : [];
  return [...top, ...flag, ...foot[arm]];
}

/** A flag for the size, with the arm on top of its corner. Regiments and battalions share a flag. */
function british(arm: Arm, size: string): Stroke[] {
  const flag = size.startsWith("XX")
    ? "M20 46H92L74 70L92 94H20Z"
    : size === "X"
      ? "M20 46L92 70L20 94Z"
      : "M20 46H92V94H20ZM56 46V94M20 70H92";
  const top: Record<Arm, Stroke[]> = {
    foot: [line("M20 46V10")],
    motor: [line("M20 46V28"), ring(11, 14, 7), ring(31, 14, 7)],
    armour: [line("M20 46V20H46V46Z")],
    recon: [line("M10 46L28 14L46 46ZM10 46L37 30")],
    guns: [line("M20 46V6M8 14V34M32 14V34")],
  };
  return [line(flag), ...top[arm]];
}

const STAR = "M50 36L73 76H27ZM50 90L27 50H73Z";
/** A flag on a circle, or a star for a brigade. Tanks have a diamond, and wheels at the sides mean trucks. */
function japanese(arm: Arm, size: string): Stroke[] {
  const gun = "M50 40V6M26 22H74M20 8Q32 22 20 36M80 8Q68 22 80 36";
  const horse = [line("M50 38V6"), solid("M50 6L80 12L50 20Z")];
  if (size === "X") {
    if (arm === "armour") return [line(STAR), line("M50 2L62 19L50 36L38 19Z")];
    if (arm === "guns") return [line(STAR), line(gun)];
    if (arm === "recon") return [line(STAR), ...horse];
    return arm === "motor" ? [line(STAR), ring(12, 63, 8), ring(88, 63, 8)] : [line(STAR)];
  }
  // A division on wheels has a sign of its own.
  if (size === "XX" && arm === "motor")
    return [
      line("M26 62H74V88H26ZM14 64Q8 75 14 86M86 64Q92 75 86 86M50 62V4L94 18L50 32"),
      solid("M70 11L94 18L70 26Z"),
    ];
  const base = arm === "armour" ? [line("M50 50L66 73L50 96L34 73Z")] : [ring(50, 74, 20)];
  if (size === "III" && arm !== "armour") base.push(solid("M43 74a7 7 0 1 0 14 0a7 7 0 1 0-14 0Z"));
  if (arm === "motor") base.push(ring(14, 74, 8), ring(86, 74, 8));
  const pole = arm === "armour" ? 50 : 54;
  if (size === "XX") return [...base, line(`M50 ${pole}V4L94 18L50 32`), solid("M70 11L94 18L70 26Z")];
  if (arm === "guns") return [...base, line(gun), line("M50 40V54")];
  if (arm === "recon") return [...base, ...horse, line("M50 38V54")];
  return [...base, line(`M50 ${pole}V6H90V32H50`)];
}

/** A flag for the size: bars along an army's, bars at both ends of a corps's, a swallow's tail for a division or a
 * brigade, a plain one for a regiment and a pennant below that. Cavalry has the lower half black. The manual tells the
 * other arms apart by letters. Here they have its signs for tanks, guns and cars under the flag. */
function soviet(arm: Arm, size: string): Stroke[] {
  const flag =
    size === "XXXX"
      ? "M24 6H92V50H24ZM24 15H92M24 41H92"
      : size === "XXX"
        ? "M24 6H92V50H24ZM35 6V50M81 6V50"
        : size === "XX" || size === "X"
          ? "M24 6H92L74 28L92 50H24Z"
          : size === "III"
            ? "M24 6H92V50H24Z"
            : "M24 6L86 28L24 50Z";
  const foot: Record<Arm, Stroke[]> = {
    foot: [],
    armour: [line("M40 76L64 60L88 76L64 92Z")],
    motor: [line("M36 68H92"), ring(49, 79, 8), ring(79, 79, 8)],
    guns: [line("M52 62V92M64 56V98M76 62V92")],
    recon: [line("M42 62H74a14 14 0 0 1 0 28H42Z")],
  };
  return [line("M24 6V96M14 96H34"), line(flag), ...foot[arm]];
}

export type Look = Pick<Face, "signs" | "symbol" | "size"> & { nation: string };
const DRAW = { german, british, japanese, soviet };

/** The strokes of a period sign, or the parts of a box. */
export function signOf({
  signs,
  nation,
  symbol,
  size: whole,
}: Look): { strokes: Stroke[] } | { box: Part[] } {
  if (signs === "nato") return { box: BOX[symbol] };
  const one = signs === "american" ? "box" : signs;
  const style = one === "period" ? (STAFF[nation] ?? "box") : one;
  // We have no Japanese sign above a division.
  const size = style === "japanese" && whole.startsWith("XX") ? "XX" : whole;
  return style === "box" ? { box: BOX_1943[symbol] } : { strokes: DRAW[style](symbol, size) };
}
