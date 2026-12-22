// The printed face of a counter: NATO symbol, size, name and strength. The map and the strip share it.
import { COUNTER } from "../data/look.ts";
import { wear } from "./wear.ts";

export type Face = {
  nation: keyof typeof COUNTER;
  /** What stands inside the box. */
  symbol: "armour" | "motor" | "foot" | "recon" | "guns";
  /** How big it is, as marks on top of the box: XX is a division. */
  size: string;
  name: string;
  /** 0 to 1, or below zero when we do not know. */
  strength: number;
  /** How battered it looks, 0 to 4. */
  hurt: number;
  /** One sign that something needs a look, or that it is fighting. */
  mark: string;
  alarm: boolean;
  star: boolean;
  /** Its commander leads it. */
  led: boolean;
  /** Not seen now, only remembered. */
  old: boolean;
  picked: boolean;
};
export const PIXELS = 256;
const INK = "#1d1a14";
const BOX = { x: 50, y: 64, w: 156, h: 96 };
const BAR = { x: 38, y: 217, w: 180, h: 11 };

/** The painted wood that shows around the printed label, and how round the label's corners are. */
const [RIM, ROUND] = [13, 20];

/** Fibres and specks of cheap card. Made once. */
let card: HTMLCanvasElement | undefined;
function grain() {
  if (card) return card;
  card = document.createElement("canvas");
  card.width = card.height = PIXELS;
  const g = card.getContext("2d") as CanvasRenderingContext2D;
  let seed = 7;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 1500; i++) {
    g.strokeStyle = roll() < 0.5 ? "#00000012" : "#ffffff1c";
    g.lineWidth = 0.6 + roll();
    const [x, y, turn, long] = [roll() * PIXELS, roll() * PIXELS, roll() * 6.3, 2 + roll() * 9];
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
    g.stroke();
  }
  return card;
}
/** The colour of the block under a label. */
export const wood = (nation: Face["nation"]) => COUNTER[nation].wood;

export function draw(g: CanvasRenderingContext2D, f: Face) {
  const { x, y, w, h } = BOX;
  const [cx, cy] = [x + w / 2, y + h / 2];
  const paper = COUNTER[f.nation];
  const inside = PIXELS - RIM * 2;
  g.save();
  g.fillStyle = f.picked ? "#ffcf5c" : paper.wood;
  g.fillRect(0, 0, PIXELS, PIXELS);
  g.beginPath();
  g.roundRect(RIM, RIM, inside, inside, ROUND);
  // The label is a little thick, so it throws a shadow on the wood.
  g.shadowColor = "#00000080";
  g.shadowBlur = 7;
  g.shadowOffsetY = 3;
  g.fillStyle = paper.base;
  g.fill();
  g.shadowColor = "transparent";
  g.save();
  g.clip();
  const shine = g.createLinearGradient(0, 0, PIXELS * 0.5, PIXELS);
  shine.addColorStop(0, "#ffffff38");
  shine.addColorStop(0.5, "#ffffff00");
  shine.addColorStop(1, "#0000002a");
  g.fillStyle = shine;
  g.fillRect(0, 0, PIXELS, PIXELS);
  g.drawImage(grain(), 0, 0);
  g.restore();
  g.strokeStyle = "#1d1a1466";
  g.lineWidth = 3;
  g.beginPath();
  g.roundRect(RIM + 8, RIM + 8, inside - 16, inside - 16, ROUND - 7);
  g.stroke();

  g.fillStyle = paper.box;
  g.fillRect(x, y, w, h);
  g.strokeStyle = g.fillStyle = INK;
  g.lineWidth = 11;
  g.lineJoin = "round";
  if (f.led) g.setLineDash([18, 12]);
  g.strokeRect(x, y, w, h);
  g.setLineDash([]);
  g.lineWidth = 9;
  g.beginPath();
  if (f.symbol === "armour") g.ellipse(cx, cy, w * 0.33, h * 0.27, 0, 0, 7);
  if (f.symbol !== "armour" && f.symbol !== "guns") {
    g.moveTo(x, y + h);
    g.lineTo(x + w, y);
  }
  if (f.symbol === "foot" || f.symbol === "motor") {
    g.moveTo(x, y);
    g.lineTo(x + w, y + h);
  }
  if (f.symbol === "motor") {
    g.moveTo(cx, y);
    g.lineTo(cx, y + h);
  }
  g.stroke();
  if (f.symbol === "guns") {
    g.beginPath();
    g.arc(cx, cy, 17, 0, 7);
    g.fill();
  }

  wear(g, f.name, f.hurt);
  g.textAlign = "center";
  g.fillStyle = INK;
  g.textBaseline = "alphabetic";
  g.font = "800 38px Geist, sans-serif";
  g.fillText(f.size, cx, 56);
  g.font = "800 50px Geist, sans-serif";
  g.fillText(f.name, cx, 208, PIXELS - 64);
  if (f.strength >= 0) {
    g.fillStyle = "#1d1a14";
    g.fillRect(BAR.x - 2, BAR.y - 2, BAR.w + 4, BAR.h + 4);
    g.fillStyle = f.strength > 0.6 ? "#7fc25a" : f.strength > 0.3 ? "#f0ae3c" : "#ee5a40";
    g.fillRect(BAR.x, BAR.y, BAR.w * f.strength, BAR.h);
  }
  if (f.mark) badge(g, PIXELS - 36, 38, f.alarm ? "#b3271a" : INK, f.mark);
  if (f.star) badge(g, 36, 38, "#b98a12", "★");
  if (f.old) {
    g.fillStyle = "#d8ccb099";
    g.fillRect(0, 0, PIXELS, PIXELS);
  }
  g.restore();
}
function badge(g: CanvasRenderingContext2D, x: number, y: number, colour: string, text: string) {
  g.fillStyle = colour;
  g.beginPath();
  g.arc(x, y, 27, 0, 7);
  g.fill();
  g.fillStyle = "#fff4dc";
  g.font = "700 38px Geist, sans-serif";
  g.fillText(text, x, y + 14);
}
