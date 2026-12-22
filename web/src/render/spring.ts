/** Something that swings back to where it belongs. `kick` sets it going. */
export class Spring {
  at = 0;
  private speed = 0;
  private stiff: number;
  private damp: number;
  constructor(stiff = 260, damp = 15) {
    [this.stiff, this.damp] = [stiff, damp];
  }
  kick(by: number) {
    this.speed += by;
  }
  update(dt: number) {
    // Small steps, or a slow frame would throw it out of the window.
    for (let left = Math.min(dt, 0.1); left > 0; left -= 0.012) {
      const step = Math.min(left, 0.012);
      this.speed += (-this.at * this.stiff - this.speed * this.damp) * step;
      this.at += this.speed * step;
    }
    return this.at;
  }
}
/** Whether the player asked for less motion. */
export const calm = matchMedia("(prefers-reduced-motion: reduce)");
