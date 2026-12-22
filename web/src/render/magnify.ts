/** How much bigger than life everything on the map is drawn from this far away: vehicles, trucks, camps, ships and
 * aircraft all by the same rule, or a lorry would tower over a tank. */
export const magnify = (far: number, most = 2.6) => Math.min(Math.max(far / 26, 1), most);
