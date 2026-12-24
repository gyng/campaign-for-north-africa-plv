// The dice of a round, as the board game would have them. The rules roll finer: a die shows which sixth of the range came up.

/** Which side of a die is up for a roll from 0 to 1. */
export const face = (roll: number) => Math.min(6, Math.floor(roll * 6) + 1);
const [L, M, R] = [4.6, 8, 11.4];
const SPOTS: Record<number, [number, number][]> = {
  1: [[M, M]],
  2: [
    [L, L],
    [R, R],
  ],
  3: [
    [L, L],
    [M, M],
    [R, R],
  ],
  4: [
    [L, L],
    [R, L],
    [L, R],
    [R, R],
  ],
  5: [
    [L, L],
    [R, L],
    [M, M],
    [L, R],
    [R, R],
  ],
  6: [
    [L, L],
    [R, L],
    [L, M],
    [R, M],
    [L, R],
    [R, R],
  ],
};
/** The spots of a die on a field of 16. */
export const spots = (n: number) =>
  SPOTS[n].map(([x, y]) => `M${x - 1.4} ${y}a1.4 1.4 0 102.8 0 1.4 1.4 0 10-2.8 0`).join("");
/** As text, for the names on the map. `say` is for who points at it. */
export const dieOf = (roll: number, side: number, say: string) =>
  `<svg class="die side${side}" viewBox="0 0 16 16" aria-hidden="true"><title>${say}</title><rect x=".8" y=".8" width="14.4" height="14.4" rx="3"/><path d="${spots(face(roll))}"/></svg>`;
/** How a roll turns a loss: from half as much to half as much again. */
export const times = (roll: number) => 0.5 + roll;
/** How a side shot, by what its die shows. */
export const LUCK = ["badly", "badly", "below average", "above average", "well", "very well"];
