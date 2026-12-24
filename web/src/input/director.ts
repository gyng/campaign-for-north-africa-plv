// Runs the camera when nobody else does: it goes where the war is worth watching, stays a while, and moves on.
import type { GameEvent } from "../sim/session.ts";
import { mention, whereabouts } from "../data/words.ts";
import { calm } from "../render/spring.ts";
import type { Camera } from "../render/camera.ts";
import type { Desk } from "../ui/desk.ts";

type Spot = { x: number; z: number };
type Shot = {
  /** The same subject has the same key, so that it is not shown twice in a row. */
  key: string;
  /** How much it is worth watching. */
  worth: number;
  far: number;
  title: string;
  /** Where it is now, or null once it is gone. */
  at: () => Spot | null;
};

/** Seconds that a shot lasts, and the least before something better may cut in. */
const [LEAST, MOST, SHORTEST] = [8, 13, 4];
/** A better shot must be this much better to cut in. */
const BETTER = 9;
/** Seconds after which a subject is as good as new, and how much it loses at first. */
const [REST, TIRED] = [45, 14];
/** Seconds that news stays worth a look. */
const FRESH = 9;
/** Hexes that the camera glides. Farther away it cuts. */
const GLIDE = 14;
/** Hexes that aircraft seem to be farther north than they are. */
const ABOVE = 1.3;
/** Every so many shots it shows the whole front. */
const WIDE = 5;
const WORTH: Record<string, [number, string]> = {
  town: [30, "changes hands"],
  surrendered: [28, "surrenders"],
  destroyed: [26, "is destroyed"],
  retreat: [13, "falls back"],
};

/** How far the subject stands right of the middle behind the menu, for each hex of distance. */
const MENU = 0.24;

export class Director {
  /** How fast the camera follows during a shot. Behind the menu it drifts. */
  get ease() {
    return this.behind ? 0.55 : 1.5;
  }
  /** Where aircraft are fighting, if anywhere. */
  dogfight: () => Spot | null = () => null;
  private desk: Desk;
  private camera: Camera;
  private shot: Shot | null = null;
  private age = 0;
  private length = MOST;
  private count = 0;
  private clock = 0;
  private shown = new Map<string, number>();
  private news: { shot: Shot; until: number }[] = [];

  constructor(desk: Desk, camera: Camera) {
    [this.desk, this.camera] = [desk, camera];
  }
  get active() {
    const { directed, menu, session } = this.desk;
    return this.behind || (directed && !menu && !session.over);
  }
  /** It shows the war behind the menu. */
  private get behind() {
    return this.desk.menu && this.desk.session.demo;
  }
  /** Where the camera looks. The menu is on the left, so there the subject goes to the right. */
  private aim(spot: Spot, far: number): [number, number, number] {
    const wide = this.behind ? far * 1.7 : far;
    if (!this.behind) return [spot.x, spot.z, wide];
    // The table beside the map makes no sense behind the menu.
    const [least, most] = this.inland(wide);
    return [Math.max(least, Math.min(most, spot.x - wide * MENU)), spot.z, wide];
  }
  /** From where to where the camera can stand without showing the side of the map. */
  private inland(wide: number) {
    const [width] = this.camera.edge;
    const half = Math.min(this.camera.half(wide), width / 2);
    return [half, width - half];
  }
  /** Whether the menu can show it: not so far west that it would lie under the menu itself. */
  private shows(s: Shot) {
    const spot = s.at();
    return !this.behind || (!!spot && spot.x - s.far * 1.7 * MENU >= this.inland(s.far * 1.7)[0]);
  }

  /** Something happened that may be worth a look. */
  hear(e: GameEvent) {
    const [worth, how] = WORTH[e.type] ?? [];
    if (!worth) return;
    const { catalog } = this.desk.session;
    const who = e.type === "town" ? catalog.towns[e.a].name : mention(e.a);
    const at = { x: e.x, z: e.z };
    const shot = { key: `${e.type}${e.a}`, worth, far: 11, title: `${who} ${how}`, at: () => at };
    this.news.push({ shot, until: this.clock + FRESH });
  }

  private shots(): Shot[] {
    const { session } = this.desk;
    const list = this.news.map((n) => n.shot);
    for (const b of session.battles) {
      const by = session.attackers(b);
      const held = [...session.units.values()].filter((u) => u.hex === b.hex && u.side !== b.side);
      if (!by.length && !held.length) continue;
      const near = `near ${whereabouts(session, b).replace(/^(at|near) /, "")}`;
      const title =
        by.length && held.length
          ? `${mention(by[0].id)} attacks ${mention(held[0].id)} ${near}`
          : `Fighting ${near}`;
      list.push({
        key: `fight${b.hex}`,
        worth: 12 + Math.min(by.length + held.length, 6) * 2,
        far: 9,
        title,
        at: () => session.battles.find((o) => o.hex === b.hex) ?? null,
      });
    }
    for (const u of session.units.values()) {
      if (u.goal < 0) continue;
      list.push({
        key: `unit${u.id}`,
        worth: 4 + Math.min(u.tanks / 40, 4),
        far: 8.5,
        title: `${mention(u.id)} on the march`,
        at: () => session.units.get(u.id) ?? null,
      });
    }
    const [trucks] = session.columns;
    if (trucks)
      list.push({
        key: "trucks",
        worth: 5,
        far: 8,
        title: "Trucks on the supply road",
        at: () => session.columns.find((c) => c.id === trucks.id) ?? null,
      });
    const planes = this.dogfight();
    if (planes) {
      // They are high up, so the ground under the middle of the picture lies behind them.
      const at = { x: planes.x, z: planes.z - ABOVE };
      const title = `Dogfight ${whereabouts(session, planes)}`;
      list.push({ key: "dogfight", worth: 21, far: 10, title, at: () => (this.dogfight() ? at : null) });
    }
    return list;
  }
  /** The middle of the front, from far above. */
  private wide(): Shot | null {
    const all = [...this.desk.session.units.values()];
    const [a, b] = [0, 1].map((side) => all.filter((u) => u.side === side));
    if (!a.length || !b.length) return null;
    const mean = (list: Spot[], k: "x" | "z") => list.reduce((sum, u) => sum + u[k], 0) / list.length;
    const at = { x: (mean(a, "x") + mean(b, "x")) / 2, z: (mean(a, "z") + mean(b, "z")) / 2 };
    return { key: "wide", worth: 8, far: 58, title: "The front", at: () => at };
  }
  /** What a subject is worth now. One that was on lately is worth less. */
  private value(s: Shot) {
    const ago = this.clock - (this.shown.get(s.key) ?? -REST);
    return s.worth - TIRED * Math.max(0, 1 - ago / REST);
  }

  private glance = 0;
  private take(shot: Shot) {
    const spot = shot.at();
    if (!spot) return;
    const { camera } = this;
    this.shot = shot;
    this.age = 0;
    this.length = LEAST + Math.random() * (MOST - LEAST);
    this.count++;
    // The first shot is there at once. The menu never cuts, it only glides.
    const first = this.count === 1;
    const cut =
      first || (!this.behind && Math.hypot(spot.x - camera.target.x, spot.z - camera.target.z) > GLIDE);
    if (cut) {
      camera.yaw = this.lean;
      camera.goTo(...this.aim(spot, shot.far * 1.18));
      camera.jump();
    }
    this.desk.caption = shot.title;
    this.desk.touch();
  }
  /** Which way the camera leans: now to one side, now to the other. */
  private get lean() {
    return calm.matches ? 0 : this.count % 2 ? 0.16 : -0.16;
  }

  update(dt: number) {
    const { desk, camera } = this;
    if (!this.active) {
      if (this.shot) {
        this.shot = null;
        desk.caption = "";
        desk.touch();
      }
      camera.yaw *= Math.exp(-dt * 6);
      return;
    }
    this.clock += dt;
    this.age += dt;
    this.news = this.news.filter((n) => n.until > this.clock);
    const now = this.shot?.at() ?? null;
    if (this.shot && now) this.shown.set(this.shot.key, this.clock);
    const over = !this.shot || !now || this.age > this.length;
    // Something better is looked for a few times a second.
    this.glance -= dt;
    if (over || (this.age > SHORTEST && this.glance < 0)) {
      this.glance = 0.25;
      const wide = over && this.count % WIDE === WIDE - 1 ? this.wide() : null;
      const best =
        wide ??
        this.shots()
          .filter((s) => s.key !== this.shot?.key && this.shows(s))
          .sort((a, b) => this.value(b) - this.value(a))[0] ??
        this.wide();
      const better =
        best && this.shot && best.worth > this.shot.worth + BETTER && this.value(best) === best.worth;
      if (best && (over || better)) this.take(best);
    }
    const spot = this.shot?.at();
    if (!this.shot || !spot) return;
    // A slow push in, with a slight turn round the subject.
    const t = calm.matches ? 0.5 : Math.min(this.age / this.length, 1);
    camera.goTo(...this.aim(spot, this.shot.far * (1.18 - 0.3 * t)));
    const lean = this.lean * (1 - 1.6 * t);
    camera.yaw += (lean - camera.yaw) * (1 - Math.exp(-dt * 1.2));
  }
}
