// The world map of the campaign page: what part of the world it shows, and where a place is on it.

/** Degrees: west, south, east, north. All that has a coast, but for Antarctica and the far north. */
export const FRAME = [-170, -57, 180, 75] as const;
/** Its width, in units of the drawing. */
export const WIDE = 1600;
const RAD = Math.PI / 180;
/** Miller's projection of 1942: Mercator's, with less stretch in the north. */
const up = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const scale = WIDE / ((FRAME[2] - FRAME[0]) * RAD);
export const TALL = Math.round((up(FRAME[3]) - up(FRAME[1])) * scale);

export const spot = (lon: number, lat: number): [x: number, y: number] => [
  (lon - FRAME[0]) * RAD * scale,
  (up(FRAME[3]) - up(lat)) * scale,
];
