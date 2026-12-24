// One aircraft over a battle: one of the first side that dives and bombs, or one of the second that comes in low and strafes.
import * as THREE from "three";
import type { Combat } from "./combat.ts";
import type { Crowd } from "./crowd.ts";
import type { Fx } from "./fx.ts";
import type { ModelName } from "./models.ts";
import type { Ground } from "./ground.ts";
import type { Point } from "./trails.ts";

/** Hexes for a metre, bigger than the tanks' so that it reads from above. */
const METRE = 0.05;
const RUN = 8;
const SPEED = 2.7;
const ease = (a: number, b: number, v: number) => THREE.MathUtils.smoothstep(v, a, b);

export class Raid {
  busy = false;
  private side = 0;
  private x = 0;
  private z = 0;
  private way = 0;
  /** Along the run, zero over the target. */
  private s = 0;
  private bomb = 1;
  private next = 0;
  private paint = "";
  private model: ModelName = "stuka";
  private at = new THREE.Object3D();
  private combat: Combat;
  private fx: Fx;
  private ground: Ground;

  constructor(combat: Combat, fx: Fx, ground: Ground) {
    [this.combat, this.fx, this.ground] = [combat, fx, ground];
    this.at.rotation.order = "YZX";
  }
  end() {
    this.busy = false;
  }
  begin(side: number, x: number, z: number, paint: string, model: ModelName) {
    Object.assign(this, { busy: true, side, x, z, paint, model, s: -RUN, bomb: 1, next: -2.2 });
    this.floor = this.ground.height(x, z);
    // Axis aircraft come from the west, the others from the east.
    this.way = (side ? Math.PI : 0) + (Math.random() - 0.5) * 1.4;
  }
  /** How high the ground is where they strike. */
  private floor = 0;
  private high(s: number) {
    if (this.side) return this.floor + 0.75 + 1.9 * (1 - ease(-5.5, -1.8, s)) + 2 * ease(-0.2, 5, s);
    return this.floor + 1 + 2.5 * (1 - ease(-2.6, -0.5, s)) + 2.4 * ease(-0.3, 5, s);
  }
  private spot(s: number) {
    return [this.x + Math.cos(this.way) * s, this.z - Math.sin(this.way) * s] as const;
  }
  update(dt: number, crowd: Crowd) {
    if (!this.busy) return;
    const { at, combat, ground, side } = this;
    this.s += dt * SPEED;
    const { s } = this;
    if (s > RUN) {
      this.busy = false;
      return;
    }
    const [x, z] = this.spot(s);
    const y = this.high(s);
    const climb = (this.high(s + 0.1) - this.high(s - 0.1)) / 0.2;
    const grown = Math.min((RUN - Math.abs(s)) / 1.5, 1);
    at.position.set(x, y, z);
    at.rotation.set(Math.sin(s * 1.3) * 0.12, this.way, Math.atan(climb));
    at.scale.setScalar(METRE * grown);
    at.updateMatrix();
    crowd.put(this.model, at.matrix, this.paint);
    const roll = Math.sin(s * 1.3) * 0.12;
    for (const tip of [-6.2, 6.2])
      this.fx.trails.add(
        Array.from({ length: 14 }, (_, k): Point => {
          const past = Math.max(s - k * 0.13, -RUN);
          const [px, pz] = this.spot(past);
          const out = tip * METRE * grown;
          return [px + Math.sin(this.way) * out, this.high(past) - out * roll, pz + Math.cos(this.way) * out];
        }),
        METRE * 0.2,
        0.4 * grown,
      );
    if (side) this.strafe(s, x, y, z);
    else this.dive(s, crowd);
    // Prop wash over the sand when it is low.
    if (y - this.floor < 1.1 && dt > 0 && Math.random() < dt * 12)
      this.fx.add("trail", x, ground.height(x, z) + 0.02, z, 1.6 * combat.size);
  }
  private dive(s: number, crowd: Crowd) {
    const drop = -0.95;
    if (this.bomb > 0 && s > drop) {
      const t = (s - drop) / 1.1;
      if (t >= 1) {
        this.bomb = 0;
        this.combat.burst(this.x, this.z, 2.3);
        for (let i = 0; i < 5; i++) this.fx.add("smoke", this.x, this.floor + 0.2, this.z, 1.8);
        return;
      }
      const [x, z] = this.spot(drop * (1 - t));
      this.at.position.set(x, this.high(drop) * (1 - t * t) + this.floor * t, z);
      this.at.rotation.set(0, this.way, -0.5 - t * 0.8);
      this.at.scale.setScalar(METRE * 1.3);
      this.at.updateMatrix();
      crowd.put("bomb", this.at.matrix, this.paint);
    }
  }
  private strafe(s: number, x: number, y: number, z: number) {
    if (s < this.next || s > 0.1) return;
    this.next = s + 0.11;
    const [tx, tz] = this.spot(s + 1.35);
    for (const w of [-1, 1]) {
      const [ox, oz] = [Math.sin(this.way) * 0.12 * w, Math.cos(this.way) * 0.12 * w];
      const [hx, hz] = [tx + ox + (Math.random() - 0.5) * 0.12, tz + oz + (Math.random() - 0.5) * 0.12];
      const to = { x: hx, y: this.ground.height(hx, hz), z: hz };
      this.combat.shoot("bullet", 1, { x: x + ox, y, z: z + oz }, to, () => {
        this.fx.add("sand", hx, to.y + 0.02, hz, 0.7);
        this.fx.add("earth", hx, to.y + 0.02, hz, 0.6);
      });
    }
  }
}
