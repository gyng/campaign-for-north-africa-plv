// A hand for the marker on the title. Each letter is the strokes of a brush, and no letter comes out the same twice.

/** The letters that the title needs: how wide each is, and its strokes. Capitals go from 0 to 100, and small letters start at 42. */
const LETTERS: Record<string, readonly [number, ...string[]]> = {
  W: [88, "M0 6 C8 40 14 72 22 102 C30 72 38 48 46 30 C52 56 58 80 66 100 C74 66 84 30 98 -10"],
  d: [46, "M38 54 C20 36 0 60 4 84 C10 106 36 88 41 54 C44 34 47 14 49 -6 C42 38 36 100 56 90"],
  e: [36, "M4 78 C24 76 40 60 30 48 C16 36 0 66 6 86 C12 102 30 98 44 82"],
  h: [44, "M14 -4 C8 34 6 70 3 101 C8 70 26 40 34 54 C42 66 28 100 50 92"],
  l: [18, "M16 -6 C10 34 0 100 22 92"],
  o: [40, "M26 44 C2 42 -4 96 18 99 C42 100 46 48 22 46 C30 58 40 60 50 54"],
  r: [34, "M8 46 C8 66 6 84 3 100 C8 70 18 46 40 50"],
  t: [28, "M18 10 C14 42 0 100 28 90", "M-4 48 C10 44 22 44 38 38"],
  " ": [26],
};

/** A stroke as points along it, in ems of a capital's height, and the seconds from the start of the word. */
export type Stroke = { points: [number, number][]; from: number; long: number };

/** The same numbers each time for the same word, so that a new size does not write it anew. */
function dice(seed: number) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647 - 0.5;
  };
}

/** Ems a second. A quick hand. */
const SPEED = 9;
const LIFT = 0.045;
const SLANT = 0.2;

export function strokes(word: string, seed: number): { strokes: Stroke[]; wide: number; long: number } {
  const roll = dice(seed * 7919 + 17);
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  const all: Stroke[] = [];
  let x = 0;
  let time = 0;
  // The line climbs and sags a little under the words.
  const sag = roll() * 0.1;
  for (const c of word) {
    const [wide, ...paths] = LETTERS[c];
    const size = 1 + roll() * 0.2;
    const turn = roll() * 0.16;
    const drop = roll() * 9;
    const phase = roll() * 20;
    for (const d of paths) {
      path.setAttribute("d", d);
      const total = path.getTotalLength();
      const count = Math.max(2, Math.ceil(total / 2.5));
      const points: [number, number][] = [];
      for (let i = 0; i <= count; i++) {
        const p = path.getPointAtLength((total * i) / count);
        // Letters stand on their foot when they grow and lean, and the hand shakes slowly.
        const px = p.x * size + (p.y - 100) * -turn + Math.sin(p.y * 0.07 + phase) * 1.3;
        const py = 100 + (p.y - 100) * size + drop + Math.sin(p.x * 0.09 + phase) * 1.5;
        const at = x + px;
        points.push([(at + (100 - py) * SLANT) / 100, (py + sag * at) / 100]);
      }
      const long = total / 100 / SPEED + 0.02;
      all.push({ points, from: time, long });
      time += long + LIFT;
    }
    x += wide * size + 2 + roll() * 7;
  }
  return { strokes: all, wide: x / 100, long: time };
}
