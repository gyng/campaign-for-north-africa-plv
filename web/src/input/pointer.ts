// The pointers: one slim arrow that changes colour, and thin marks that say what a click would do. Each is an SVG of
// 32 by 32 pixels with the point that counts.
import { calm } from "../render/spring.ts";

const DARK = "#1d1712";
const PALE = "#f8efd8";
const AMBER = "#ffcf5c";
const RED = "#ff5a36";
/** `or` is the system's own, for whoever prefers that. */
type Mark = { art: string; at: readonly [x: number, y: number]; or: string };

const arrow = (fill: string) =>
  `<path d="M3 2.5v18.5l5.2-5h7.4z" fill="${fill}" stroke="${DARK}" stroke-width="1.3" stroke-linejoin="round"/>`;
/** A thin line with a dark edge, so that it shows on sand, snow and sea. */
const line = (d: string, ink: string, more = "") =>
  `<g fill="none" stroke-linecap="round" stroke-linejoin="round" ${more}><path d="${d}" stroke="${DARK}" stroke-width="3.4"/><path d="${d}" stroke="${ink}" stroke-width="1.5"/></g>`;
const dot = (ink: string) =>
  `<circle cx="16" cy="16" r="1.7" fill="${ink}" stroke="${DARK}" stroke-width=".9"/>`;
const ring = "M22 16a6 6 0 1 1-12 0 6 6 0 1 1 12 0";
const ticks = "M16 6v5M16 21v5M6 16h5M21 16h5";
const corners = "M7 11V7h4M21 7h4v4M25 21v4h-4M11 25H7v-4";
const mid = (art: string, or: string): Mark => ({ art, at: [16, 16], or });

const MARKS = {
  arrow: { art: arrow(PALE), at: [3, 2], or: "default" },
  /** Something to click. */
  point: { art: arrow(AMBER), at: [3, 2], or: "pointer" },
  /** One of yours. */
  select: mid(line(corners, AMBER) + dot(AMBER), "pointer"),
  /** A box round several. */
  box: mid(line("M16 9v14M9 16h14", PALE), "crosshair"),
  /** The enemy, a fight or a column, to read about. */
  look: {
    art: line("M20 13.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0M18.3 18.3L25 25", PALE),
    at: [13, 13],
    or: "pointer",
  },
  move: mid(line(ring, AMBER) + dot(AMBER), "default"),
  /** It takes longer than the unit can march in one go. */
  far: mid(
    line(
      "M16 10a6 6 0 0 1 5.2 3M22 17.5a6 6 0 0 1-3.5 4M14.5 21.8a6 6 0 0 1-4-3.8M10.2 14.5a6 6 0 0 1 2.6-3.6",
      AMBER,
    ) + dot(AMBER),
    "default",
  ),
  /** After the orders it has. */
  queue: mid(line(ring, AMBER) + dot(AMBER) + line("M25.5 5v6M22.5 8h6", PALE), "copy"),
  /** No way there. */
  no: mid(line(`${ring}M11.8 11.8l8.4 8.4`, PALE), "not-allowed"),
  attack: mid(line(ticks, RED) + dot(RED), "crosshair"),
  /** The odds are with you. */
  strong: mid(line(ticks, RED) + line("M20 16a4 4 0 1 1-8 0 4 4 0 1 1 8 0", RED) + dot(AMBER), "crosshair"),
  /** The odds are against you. */
  risky: mid(line(ticks, PALE, 'transform="rotate(45 16 16)"') + dot(RED), "crosshair"),
  grab: mid(
    line("M13.5 9L16 6.5 18.5 9M13.5 23l2.5 2.5 2.5-2.5M9 13.5L6.5 16 9 18.5M23 13.5l2.5 2.5-2.5 2.5", PALE) +
      dot(PALE),
    "grabbing",
  ),
  slide: mid(line("M10 12.5L6.5 16l3.5 3.5M22 12.5l3.5 3.5-3.5 3.5M6.5 16h19", PALE), "ew-resize"),
  /** For the lunch beside the map. */
  fork: {
    art: line("M12.5 4v4.5q0 3.5 3.5 3.5t3.5-3.5V4M16 4v23", PALE, 'transform="rotate(-45 16 16)"'),
    at: [7, 7],
    or: "pointer",
  },
  stir: mid(
    line(
      "M16.5 16a1.5 1.5 0 0 0-3 0c0 3 5.5 3.5 6.5 0 1-4-3-7-6.5-6-5 1.5-6 8-2 11.5 4.5 4 12 1.5 13.5-4",
      PALE,
    ),
    "pointer",
  ),
} satisfies Record<string, Mark>;
export type Kind = keyof typeof MARKS;

const made = new Map<string, string>();
const picture = (kind: Kind, size = 1) => {
  const { art, at } = MARKS[kind];
  // It grows and shrinks round the point that counts.
  const [x, y] = at.map((v) => v * (1 - size));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><g transform="translate(${x} ${y}) scale(${size})">${art}</g></svg>`;
};
const css = (kind: Kind, size = 1) => {
  const key = kind + size;
  const { at, or } = MARKS[kind];
  if (!made.has(key))
    made.set(
      key,
      `url("data:image/svg+xml,${encodeURIComponent(picture(kind, size))}") ${at.join(" ")}, ${or}`,
    );
  return made.get(key) as string;
};

/** Sizes while a new mark settles, one for each frame. */
const POP = [0.7, 0.85, 1.15, 1.2, 1.1, 1];
const PRESSED = 0.8;
/** What stays behind for a moment where an order was given. */
const SPLASH: Partial<Record<Kind, Keyframe[]>> = {
  move: [
    { scale: 0.8, opacity: 1 },
    { scale: 2.3, opacity: 0 },
  ],
  select: [
    { scale: 1.7, opacity: 0 },
    { scale: 0.85, opacity: 1, offset: 0.55 },
    { scale: 1, opacity: 0 },
  ],
  attack: [
    { scale: 2.2, rotate: "45deg", opacity: 0 },
    { scale: 0.8, rotate: "0deg", opacity: 1, offset: 0.5 },
    { scale: 1.3, opacity: 0 },
  ],
  no: [
    { translate: "-5px 0" },
    { translate: "5px 0" },
    { translate: "-4px 0" },
    { translate: "3px 0", opacity: 1 },
    { opacity: 0 },
  ],
};
const LIKE: Partial<Record<Kind, Kind>> = { far: "move", queue: "move", strong: "attack", risky: "attack" };
const SPLASH_MS = 340;

/** The pointer over the map. Over the panels, CSS picks from the same set. */
export class Pointer {
  private kind: Kind = "arrow";
  on = false;
  private down = false;
  private step = POP.length;
  private worn = "";
  private map: HTMLElement;
  constructor(map: HTMLElement) {
    this.map = map;
    addEventListener("pointerdown", () => (this.down = true));
    for (const end of ["pointerup", "pointercancel", "blur"])
      addEventListener(end, () => (this.down = false));
  }
  /** Ours, or the system's. */
  wear(on: boolean) {
    this.on = on;
    const { style } = document.documentElement;
    for (const kind of ["arrow", "point", "grab", "box", "slide"] as const)
      if (on) style.setProperty(`--cursor-${kind}`, css(kind));
      else style.removeProperty(`--cursor-${kind}`);
  }
  /** Once a frame. */
  show(kind: Kind) {
    if (kind !== this.kind)
      [this.kind, this.step] = [kind, calm.matches || kind === "arrow" ? POP.length : 0];
    const size = this.down && !calm.matches ? PRESSED : (POP[this.step++] ?? 1);
    const next = this.on ? css(kind, size) : MARKS[kind].or;
    if (next !== this.worn) this.map.style.cursor = this.worn = next;
  }
  splash(x: number, y: number, kind = this.kind) {
    const how = SPLASH[LIKE[kind] ?? kind];
    if (!how || !this.on || calm.matches) return;
    const el = document.createElement("i");
    el.className = "splash";
    el.style.cssText = `left:${x - 16}px;top:${y - 16}px`;
    el.innerHTML = picture(kind);
    document.body.append(el);
    el.animate(how, { duration: SPLASH_MS, easing: "cubic-bezier(0.2, 0.8, 0.3, 1)" }).onfinish = () =>
      el.remove();
  }
}
