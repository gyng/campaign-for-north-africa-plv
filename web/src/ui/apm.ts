// How busy the player is. Only for fun.
const MINUTE = 60_000;

export class Apm {
  total = 0;
  orders = 0;
  peak = 0;
  private times: number[] = [];
  private began = performance.now();

  /** Anything done on purpose: picking, looking somewhere by key, or an order. */
  act(order = false) {
    const now = performance.now();
    this.total++;
    if (order) this.orders++;
    this.times.push(now);
    while (now - this.times[0] > MINUTE) this.times.shift();
    // In the first minute there is too little to go by.
    if (now - this.began > MINUTE / 2) this.peak = Math.max(this.peak, this.now);
  }
  /** Actions in the last minute. */
  get now() {
    const since = performance.now() - MINUTE;
    const count = this.times.filter((t) => t > since).length;
    const part = Math.min(1, Math.max((performance.now() - this.began) / MINUTE, 1 / 6));
    return Math.round(count / part);
  }
  get mean() {
    return Math.round(this.total / Math.max((performance.now() - this.began) / MINUTE, 1 / 2));
  }
}
