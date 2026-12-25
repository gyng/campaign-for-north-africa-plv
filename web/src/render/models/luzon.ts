// What fought on Luzon in 1941 and 1942, where no other file has it. Sizes are the real ones: Curtiss P-40E 9.50 m long,
// 11.38 m span.
import { GLASS, Kit, PLAIN, RUBBER, STEEL } from "./kit.ts";
import { blades, onSides, onWings, panel, starDisc } from "./planes.ts";

/** Long nose with a deep chin, where the radiators sat. */
function p40() {
  const k = new Kit(PLAIN);
  k.tube([
    [4.35, 0.02, 0.24, 0.24],
    [3.9, -0.1, 0.42, 0.5],
    [3.1, -0.16, 0.5, 0.68],
    [1.9, -0.1, 0.52, 0.7],
    [0.4, 0.02, 0.52, 0.68],
    [-1.2, 0.14, 0.45, 0.52],
    [-3.0, 0.26, 0.24, 0.28],
    [-4.7, 0.34, 0.08, 0.1],
  ]);
  // The open mouth under the spinner.
  k.tube(
    [
      [3.98, -0.32, 0.3, 0.24],
      [3.94, -0.32, 0.3, 0.24],
    ],
    8,
    RUBBER,
  );
  k.rod([4.3, 0.02, 0], [4.85, 0.02, 0], 0.26, 0.05, 8, STEEL);
  blades(k, 4.5, 0.02, 1.65);
  k.hull(
    [
      [1.15, 0.55, 0.32],
      [0.7, 1.02, 0.27],
      [-0.7, 1.0, 0.26],
      [-1.9, 0.55, 0.2],
    ],
    GLASS,
  );
  panel(k, [1.6, -0.95, -0.42, 0.4, 0.36], [1.5, -0.75, -0.36, 1.5, 0.32]);
  panel(k, [1.5, -0.75, -0.36, 1.5, 0.32], [0.95, -0.35, 0.06, 5.69, 0.1]);
  onWings(k, [1.5, -0.75, -0.36, 1.5, 0.32], [0.95, -0.35, 0.06, 5.69, 0.1], starDisc(0.62, 0.42, 4.1), [-1]);
  onSides(k, starDisc(0.36, -2.1, 0.2), 0.36, 0.13, -2.1);
  panel(k, [-3.3, -4.3, 0.42, 0.08, 0.13], [-3.6, -4.3, 0.42, 1.95, 0.06]);
  k.side(
    [
      [-3.3, 0.5],
      [-3.9, 1.6],
      [-4.4, 1.62],
      [-4.8, 1.0],
      [-4.8, 0.24],
    ],
    -0.05,
    0.05,
  );
  return k;
}
export const LUZON = { p40: p40() };
