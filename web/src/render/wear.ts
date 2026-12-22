// What the war does to a counter: scuffs first, then scorched corners, holes and tears down to the wood.
import { PIXELS } from "./face.ts";

/** The same knocks each time for the same counter. */
function dice(name: string) {
  let s = 7;
  for (const c of name) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

/** `hurt` is 0 to 4. Whole steps, so that a counter is drawn anew only now and then. */
export function wear(g: CanvasRenderingContext2D, name: string, hurt: number) {
  if (hurt < 1) return;
  const roll = dice(name);
  const N = PIXELS;
  g.save();
  g.lineCap = "round";
  // Faded and dusty.
  g.fillStyle = `rgb(74 58 38 / ${hurt * 0.07})`;
  g.fillRect(0, 0, N, N);
  // Card worn white along the edges.
  g.fillStyle = "#efe4c8c0";
  for (let i = 0; i < hurt * 9; i++) {
    const [along, deep, long] = [roll() * N, 3 + roll() * 5 * Math.sqrt(hurt), 8 + roll() * 26];
    const side = (roll() * 4) | 0;
    if (side < 2) g.fillRect(along, side ? N - deep : 0, long, deep);
    else g.fillRect(side === 2 ? 0 : N - deep, along, deep, long);
  }
  for (let i = 0; i < hurt * 5; i++) {
    const [x, y, turn, long] = [roll() * N, roll() * N, roll() * 7, 14 + roll() * 22 * hurt];
    g.strokeStyle = roll() > 0.5 ? "#f3ead280" : "#2a211690";
    g.lineWidth = 1.5 + roll() * 2.5;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(turn) * long, y + Math.sin(turn) * long);
    g.stroke();
  }
  // The corner that takes the next blow. Never the top right, where the badge is.
  const corners = [
    [0, N],
    [N, N],
    [0, 0],
  ].sort(() => roll() - 0.5);
  for (const [x, y] of corners.slice(0, hurt - 1)) {
    const wide = N * (0.24 + 0.07 * hurt + roll() * 0.08);
    const burn = g.createRadialGradient(x, y, wide * 0.2, x, y, wide);
    burn.addColorStop(0, "#120c07f0");
    burn.addColorStop(0.45, "#2b1a0ec0");
    burn.addColorStop(0.75, "#5b38186e");
    burn.addColorStop(1, "#5b381800");
    g.fillStyle = burn;
    g.fillRect(0, 0, N, N);
  }
  // Splinter holes, with a light rim where the card is torn up.
  for (let i = 0; i < (hurt - 2) * 4; i++) {
    const [x, y, r] = [24 + roll() * (N - 48), 24 + roll() * (N - 48), 4 + roll() * 6];
    g.fillStyle = "#e9dcbcb0";
    blob(g, x - 1.5, y - 1.5, r * 1.45, roll);
    g.fillStyle = "#17100a";
    blob(g, x, y, r, roll);
  }
  // A strip torn off, down to the wood.
  if (hurt > 3) {
    const y = N * (0.3 + roll() * 0.3);
    const [left, right] = [y, y + (roll() - 0.5) * 60];
    const crack = Array.from({ length: 12 }, (_, i) => [
      (i / 11) * N,
      left + ((right - left) * i) / 11 + (roll() - 0.5) * 16,
    ]);
    for (const [colour, width] of [
      ["#efe4c8", 10],
      ["#3a2413", 4],
    ] as const) {
      g.strokeStyle = colour;
      g.lineWidth = width;
      g.beginPath();
      for (const [x, at] of crack) g.lineTo(x, at);
      g.stroke();
    }
  }
  g.restore();
}
function blob(g: CanvasRenderingContext2D, x: number, y: number, r: number, roll: () => number) {
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const [a, far] = [(i / 8) * Math.PI * 2, r * (0.7 + roll() * 0.6)];
    g.lineTo(x + Math.cos(a) * far, y + Math.sin(a) * far);
  }
  g.fill();
}
