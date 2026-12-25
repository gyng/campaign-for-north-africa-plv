// The world map of the campaign page: what part of the world it shows, and where a place is on it.

/** Degrees: west, south, east, north. From the Great Lakes to Japan. */
export const FRAME = [-100, -11, 148, 66] as const;
/** Its width, in units of the drawing. */
export const WIDE = 1600;
const RAD = Math.PI / 180;
/** Miller's projection of 1942: Mercator's, with less stretch in the north. */
const up = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * RAD));
const scale = WIDE / ((FRAME[2] - FRAME[0]) * RAD);
export const TALL = Math.round((up(FRAME[3]) - up(FRAME[1])) * scale);

/** The far south, in a small frame of its own in the corner: the end of South America. `at` is its upper left corner. */
export const INSET = { frame: [-77, -57, -51, -45], at: [14, TALL - 132], wide: 134, tall: 118 } as const;
/** Where a place in the far south is, which may be outside of that small frame. */
export const south = (lon: number, lat: number): [x: number, y: number] => {
  const { frame, at, wide, tall } = INSET;
  return [
    at[0] + ((lon - frame[0]) / (frame[2] - frame[0])) * wide,
    at[1] + ((up(frame[3]) - up(lat)) / (up(frame[3]) - up(frame[1]))) * tall,
  ];
};

export const spot = (lon: number, lat: number): [x: number, y: number] =>
  lat < INSET.frame[3] ? south(lon, lat) : world(lon, lat);
const world = (lon: number, lat: number): [x: number, y: number] => [
  (lon - FRAME[0]) * RAD * scale,
  (up(FRAME[3]) - up(lat)) * scale,
];
