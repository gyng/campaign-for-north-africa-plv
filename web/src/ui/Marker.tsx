// The game began in North Africa and has gone round the world since. So a marker strikes the name out on the box, and
// writes over it what the campaign is for by now.
import { useEffect, useRef } from "react";
import { type Stroke, strokes } from "./letters.ts";

const WORLD = "the World";
const INK = "#17120c";
const PAINT = "#f7f1e0";
/** Seconds to look at the title first, and for one line through it. */
const WAIT = 1.3;
const STRIKE = 0.24;
/** Space beside the title for the ends of the lines. */
const SIDE = 14;

/** When it began. It plays once, not each time that the player comes back to the menu. */
let began = 0;

type Mark = { strokes: Stroke[]; x: number; y: number; em: number; turn: number; from: number; ink: string };

/** Two quick lines there and back. */
const LINES: Stroke[] = [
  [0, 0.5, 1, 0.36],
  [0.99, 0.66, 0.02, 0.6],
].map(([x0, y0, x1, y1], n) => ({
  points: Array.from({ length: 40 }, (_, i) => {
    const s = i / 39;
    return [x0 + (x1 - x0) * s, y0 + (y1 - y0) * s + Math.sin(s * 5 + n * 2) * 0.035] as [number, number];
  }),
  from: n * (STRIKE + 0.05),
  long: STRIKE,
}));

/** A flat brush held aslant: a bundle of hairs side by side, some of which run dry before the end of a stroke. */
function paint(pen: CanvasRenderingContext2D, m: Mark, now: number, sx = m.em) {
  const wide = m.em * 0.15;
  const hairs = 11;
  pen.save();
  pen.translate(m.x, m.y);
  pen.rotate(m.turn);
  pen.strokeStyle = m.ink;
  pen.lineCap = pen.lineJoin = "round";
  pen.lineWidth = (wide / hairs) * 2.1;
  m.strokes.forEach(({ points, from, long }, n) => {
    const done = Math.min(1, (now - m.from - from) / long);
    if (done <= 0) return;
    // The hand is slow where a stroke starts and quick at its end.
    const last = Math.max(1, Math.round((points.length - 1) * done ** 1.25));
    for (let h = 0; h < hairs; h++) {
      const off = (h / (hairs - 1) - 0.5) * wide;
      const dry = Math.abs(Math.sin(n * 12.9 + h * 78.2) * 43758.5) % 1;
      const end = Math.min(last, Math.round((points.length - 1) * (dry < 0.35 ? 0.72 + dry : 1)));
      pen.beginPath();
      for (let i = dry > 0.8 ? 1 : 0; i <= end; i++)
        pen.lineTo(points[i][0] * sx + off * 0.82, points[i][1] * m.em - off * 0.57);
      pen.stroke();
    }
  });
  pen.restore();
}

export function Marker() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const struck = canvas.parentElement!;
    const title = canvas.closest<HTMLElement>(".title")!;
    const pen = canvas.getContext("2d")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const world = strokes(WORLD, 7);
    began ||= performance.now();
    let frame = 0;
    const lay = () => {
      cancelAnimationFrame(frame);
      const wide = title.offsetWidth;
      const high = title.offsetHeight;
      const { offsetTop: top, offsetHeight: tall } = struck;
      const pad = high * 0.3;
      const sharp = Math.min(2, devicePixelRatio);
      canvas.style.cssText = `left:${-SIDE}px;top:${-pad}px;width:${wide + 2 * SIDE}px;height:${high + 2 * pad}px`;
      canvas.width = (wide + 2 * SIDE) * sharp;
      canvas.height = (high + 2 * pad) * sharp;
      const line = { strokes: LINES, x: -wide * 0.02, y: top, em: tall, turn: 0, from: WAIT, ink: INK };
      const em = Math.min(tall * 1.45, (wide * 0.92) / world.wide);
      const word = {
        strokes: world.strokes,
        x: (wide - world.wide * em) * 0.55,
        y: top + tall * 0.98 - em * 0.94,
        em,
        turn: -0.055,
        from: WAIT + 2 * STRIKE + 0.4,
        ink: PAINT,
      };
      const draw = () => {
        const now = still ? Infinity : (performance.now() - began) / 1000;
        pen.setTransform(sharp, 0, 0, sharp, SIDE * sharp, pad * sharp);
        pen.clearRect(-SIDE, -pad, wide + 2 * SIDE, high + 2 * pad);
        paint(pen, line, now, wide * 1.04);
        paint(pen, word, now);
        if (now < word.from + world.long + 0.2) frame = requestAnimationFrame(draw);
      };
      draw();
    };
    lay();
    addEventListener("resize", lay);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("resize", lay);
    };
  }, []);
  return <canvas ref={ref} className="marker" aria-hidden />;
}
