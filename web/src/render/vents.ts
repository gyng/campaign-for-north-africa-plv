// Steam with sulphur in it, which rises from the hot ground of Iwo Jima.
import type { Session } from "../sim/session.ts";
import type { Fx } from "./fx.ts";
import type { Ground } from "./ground.ts";
import { dice } from "./noise.ts";

/** How many holes there are round each place, and how far out, in hexes. Suribachi steamed from its crater. */
const PLACES: Record<string, [count: number, wide: number]> = {
  sulphur: [7, 0.9],
  motoyama: [4, 1.1],
  suribachi: [4, 0.4],
  airfieldthree: [2, 0.9],
  hillb: [2, 0.8],
  hillnishi: [3, 0.7],
};
/** Seconds between two puffs of one hole, and hexes from the eye beyond which nobody sees them. */
const [PAUSE, SEEN] = [0.5, 26];

export class Vents {
  private holes: { x: number; y: number; z: number; wait: number }[] = [];
  private fx: Fx;

  constructor(session: Session, ground: Ground, fx: Fx) {
    this.fx = fx;
    if (session.theatre.look !== "ash") return;
    const roll = dice(1945);
    for (const [i, t] of session.catalog.towns.entries()) {
      const [count, wide] = PLACES[t.key] ?? [0, 0];
      for (let k = 0; k < count; k++) {
        const [a, r] = [roll() * Math.PI * 2, 0.15 + Math.sqrt(roll()) * wide];
        const [x, z] = [session.towns[i].x + Math.cos(a) * r, session.towns[i].z + Math.sin(a) * r];
        const y = ground.height(x, z);
        if (y > 0.02 && ground.land.wayOff(x, z) > 0.08) this.holes.push({ x, y, z, wait: roll() * PAUSE });
      }
    }
  }

  update(dt: number, far: number) {
    if (far > SEEN) return;
    for (const h of this.holes) {
      h.wait -= dt;
      if (h.wait > 0) continue;
      h.wait = PAUSE * (0.7 + Math.random() * 0.6);
      this.fx.add("vapour", h.x, h.y + 0.01, h.z, 0.8 + Math.random() * 0.5);
    }
  }
}
