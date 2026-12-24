// Runs the camera when nobody else does: it goes where the war is worth watching, stays a while, and moves on.
import type { GameEvent } from "../sim/session.ts";
import { chance } from "../ui/odds.ts";
import { holders } from "../data/story.ts";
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
  /** Why it is shown. */
  why?: string;
  /** The hex of the fight that it is about. */
  hex?: number;
  /** What the action runs along, as a direction on the map. A low camera stands beside that line, or behind it. */
  along?: () => Spot | null;
  /** How near a low camera goes. Without it the shot is from above. */
  near?: number;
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
/** Times that one subject may be shown on end, each from another side, while nothing is as good. */
const TAKES = 3;
/** A fight worth this much is a scene of its own. */
const SCENE = 24;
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

/** A way to film: how far round from the line of the action, how steeply, and how both change while it lasts. */
type Angle = { round: number; steep: number; turn: number; climb: number; near: number };
const ANGLES: Angle[] = [
  // From the side, so that both parties are in the picture.
  { round: Math.PI / 2, steep: 0.34, turn: 0.4, climb: 0.05, near: 1 },
  // Over the shoulder of those who go forward.
  { round: Math.PI + 0.35, steep: 0.4, turn: -0.3, climb: -0.08, near: 1.1 },
  // Up from the ground, until the place lies open.
  { round: -Math.PI / 2 + 0.5, steep: 0.24, turn: 0.25, climb: 0.38, near: 1.15 },
  // A circle round it, from higher up.
  { round: 0.7, steep: 0.62, turn: 0.9, climb: -0.1, near: 1.35 },
  // From in front, as they come.
  { round: 0.3, steep: 0.28, turn: 0.2, climb: 0.02, near: 0.95 },
];
/** How far a hill may stand in the way, in hexes. */
const HIDDEN = 0.05;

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
  /** How the shot is filmed, if not from above, and how often its subject has been on already. */
  private angle: (Angle & { yaw: number }) | null = null;
  private takes = 0;
  private told = 0;
  /** The height of the land. */
  level: (x: number, z: number) => number = () => 0;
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
    // Who watches hears of all else from the story.
    if (!worth || (!this.behind && e.type !== "retreat")) return;
    const { catalog } = this.desk.session;
    const who = e.type === "town" ? catalog.towns[e.a].name : mention(e.a);
    const at = { x: e.x, z: e.z };
    const shot = { key: `${e.type}${e.a}`, worth, far: 11, title: `${who} ${how}`, at: () => at };
    this.news.push({ shot, until: this.clock + FRESH });
  }

  /** What the story has told since the last look, and where. */
  private follow() {
    const { beats } = this.desk.story;
    for (const b of beats.slice(-6)) {
      if (b.id <= this.told || b.weight < 2 || !b.at) continue;
      const at = { x: b.x, z: b.z };
      const worth = b.weight === 3 ? 34 : 18;
      const shot = { key: `beat${b.id}`, worth, far: 11, near: 6.5, title: b.text, why: b.why, at: () => at };
      this.news.push({ shot, until: this.clock + FRESH });
    }
    this.told = beats.at(-1)?.id ?? 0;
  }

  private shots(): Shot[] {
    const { session, story } = this.desk;
    const list = this.news.map((n) => n.shot);
    for (const b of session.battles) {
      const by = session.attackers(b);
      const held = holders(session, b);
      if (!by.length && !held.length) continue;
      const near = `near ${whereabouts(session, b).replace(/^(at|near) /, "")}`;
      const title =
        by.length && held.length
          ? `${mention(by[0].id)} attacks ${mention(held[0].id)} ${near}`
          : `Fighting ${near}`;
      const town = session.towns.findIndex((t) => t.hex === b.hex);
      const stake = town < 0 ? 0 : story.stake(session, town);
      // An open fight is more exciting than one that is as good as over.
      const open = b.rounds && Math.abs(b.edge) < 3 ? 3 : 0;
      const matter = town < 0 ? "" : `${story.matter(session, town)} `;
      list.push({
        key: `fight${b.hex}`,
        worth: 14 + Math.min(by.length + held.length, 6) * 2 + stake + open,
        far: 9,
        near: 5.2,
        hex: b.hex,
        title,
        why: b.rounds ? `${matter}${chance(b.edge)[0]}, round ${b.rounds}.` : matter,
        along: () => {
          const from = session.attackers(b).find((u) => u.side === b.side);
          return from ? { x: b.x - from.x, z: b.z - from.z } : null;
        },
        at: () => session.battles.find((o) => o.hex === b.hex) ?? null,
      });
    }
    for (const u of session.units.values()) {
      if (u.goal < 0) continue;
      const aim = session.towns.findIndex((t) => t.hex === u.goal && t.side !== u.side);
      const target = session.towns[aim];
      const far = target ? Math.hypot(target.x - u.x, target.z - u.z) : Infinity;
      const closing = far < 6 ? story.stake(session, aim) : 0;
      let [was, way] = [{ x: u.x, z: u.z }, null as Spot | null];
      list.push({
        key: `unit${u.id}`,
        worth: 4 + Math.min(u.tanks / 40, 4) + closing,
        far: 8.5,
        near: 4.4,
        title: closing
          ? `${mention(u.id)} closes in on ${session.catalog.towns[aim].name}`
          : `${mention(u.id)} on the march`,
        why: closing ? story.matter(session, aim) : "",
        along: () => {
          const now = session.units.get(u.id);
          if (!now) return way;
          const [x, z] = [now.x - was.x, now.z - was.z];
          if (Math.hypot(x, z) > 0.05)
            [way, was] = [
              { x, z },
              { x: now.x, z: now.z },
            ];
          return way ?? (target ? { x: target.x - now.x, z: target.z - now.z } : null);
        },
        at: () => session.units.get(u.id) ?? null,
      });
    }
    const [trucks] = session.columns;
    if (trucks)
      list.push({
        key: "trucks",
        worth: 5,
        far: 8,
        near: 4.2,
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
    const why = this.desk.story.standing && `If it ended now: ${this.desk.story.standing}`;
    return { key: "wide", worth: 8, far: 58, title: "The front", why, at: () => at };
  }
  /** What a subject is worth now. One that was on lately is worth less. */
  private value(s: Shot) {
    const ago = this.clock - (this.shown.get(s.key) ?? -REST);
    return s.worth - TIRED * Math.max(0, 1 - ago / REST);
  }

  /** Whether a hill hides the spot from there. */
  private hidden({ x, z }: Spot, yaw: number, steep: number, far: number) {
    const [back, high] = [Math.cos(steep) * far, Math.sin(steep) * far];
    const foot = Math.max(this.level(x, z), 0);
    return [0.25, 0.45, 0.65, 0.85].some(
      (t) =>
        this.level(x + Math.sin(yaw) * back * t, z + Math.cos(yaw) * back * t) > foot + high * t + HIDDEN,
    );
  }
  /** Picks how to film it: the next way that no hill spoils, or none if it is best seen from above. */
  private frame(shot: Shot, spot: Spot) {
    const { settings } = this.desk;
    // Whoever wants the paper map wants to see it.
    if (this.behind || !settings.film || settings.map === "paper" || !shot.near) return null;
    const way = shot.along?.();
    // The yaw of a camera is where it stands, seen from the subject. That line is where the action goes.
    const line = way ? Math.atan2(way.x, way.z) : this.count * 2.4;
    for (let i = 0; i < ANGLES.length; i++) {
      const angle = ANGLES[(this.count + i) % ANGLES.length];
      for (const side of this.count % 2 ? [1, -1] : [-1, 1]) {
        const yaw = line + angle.round * side;
        const far = shot.near * angle.near;
        if (!this.hidden(spot, yaw, angle.steep, far))
          return { ...angle, yaw, turn: angle.turn * side, near: far };
      }
    }
    return null;
  }
  /** Lets go of the camera, back to the view of the map. */
  private rest() {
    this.angle = null;
    if (!this.desk.low) return;
    this.desk.low = false;
    this.camera.hold(null);
  }

  private glance = 0;
  private take(shot: Shot) {
    const spot = shot.at();
    if (!spot) return;
    const { camera, desk } = this;
    this.takes = shot.key === this.shot?.key ? this.takes + 1 : 1;
    this.shot = shot;
    this.age = 0;
    this.length = LEAST + Math.random() * (MOST - LEAST);
    this.count++;
    desk.scene = { title: shot.title, why: shot.why ?? "", hex: shot.hex ?? -1 };
    desk.touch();
    const were = !!this.angle;
    const angle = this.frame(shot, spot);
    if (!angle) this.rest();
    this.angle = angle;
    if (angle) {
      // A film cuts from one angle to the next.
      desk.low = true;
      camera.hold({ yaw: angle.yaw, pitch: angle.steep });
      camera.goTo(spot.x, spot.z, angle.near);
      camera.jump();
      return;
    }
    // The first shot is there at once. The menu never cuts, it only glides.
    const first = this.count === 1;
    const cut =
      first ||
      were ||
      (!this.behind && Math.hypot(spot.x - camera.target.x, spot.z - camera.target.z) > GLIDE);
    if (cut) {
      camera.yaw = this.lean;
      camera.goTo(...this.aim(spot, shot.far * 1.18));
      camera.jump();
    }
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
        desk.scene = null;
        this.rest();
        desk.touch();
      }
      camera.yaw *= Math.exp(-dt * 6);
      return;
    }
    this.clock += dt;
    this.age += dt;
    this.news = this.news.filter((n) => n.until > this.clock);
    if (!this.behind) this.follow();
    if (this.angle && (!desk.settings.film || desk.settings.map === "paper")) this.age = Infinity;
    const now = this.shot?.at() ?? null;
    if (this.shot && now) this.shown.set(this.shot.key, this.clock);
    const over = !this.shot || !now || this.age > this.length;
    // Something better is looked for a few times a second.
    this.glance -= dt;
    if (over || (this.age > SHORTEST && this.glance < 0)) {
      this.glance = 0.25;
      // The best fight stays on, from another side.
      const again = over && !this.behind && (this.shot?.worth ?? 0) >= SCENE && this.takes < TAKES;
      const wide = over && !again && this.count % WIDE === WIDE - 1 ? this.wide() : null;
      const best =
        wide ??
        this.shots()
          .filter((s) => (s.key !== this.shot?.key || again) && this.shows(s))
          .sort((a, b) => this.value(b) - this.value(a))[0] ??
        this.wide();
      const better =
        best && this.shot && best.worth > this.shot.worth + BETTER && this.value(best) === best.worth;
      if (best && (over || better)) this.take(best);
    }
    const spot = this.shot?.at();
    if (!this.shot || !spot) return;
    if (this.angle) {
      const { yaw, steep, turn, climb, near } = this.angle;
      const t = calm.matches ? 0.5 : Math.min(this.age / this.length, 1);
      camera.hand = { yaw: yaw + turn * (t - 0.5), pitch: steep + climb * t };
      camera.goTo(spot.x, spot.z, near * (1.06 - 0.12 * t));
      return;
    }
    // A slow push in, with a slight turn round the subject.
    const t = calm.matches ? 0.5 : Math.min(this.age / this.length, 1);
    camera.goTo(...this.aim(spot, this.shot.far * (1.18 - 0.3 * t)));
    const lean = this.lean * (1 - 1.6 * t);
    camera.yaw += (lean - camera.yaw) * (1 - Math.exp(-dt * 1.2));
  }
}
