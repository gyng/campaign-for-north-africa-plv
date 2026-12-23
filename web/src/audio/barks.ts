// Who speaks up, and when. Mostly nobody: one voice at a time, with silence in between.
import { BARKS, fits, type Line, type Situation, voicesOf } from "../data/barks.ts";
import type { GameEvent, Session, Unit } from "../sim/session.ts";
import type { Report } from "../data/traffic.ts";
import { placeOf } from "./place.ts";
import type { Sound } from "./sound.ts";

/** Higher ones cut off lower ones. The player's orders are answered at once, chatter waits for a quiet moment. */
const RANK: Record<Situation, number> = {
  move: 3,
  attack: 3,
  delegate: 3,
  picked: 2,
  again: 2,
  noFuel: 1,
  noWater: 1,
  noAmmo: 1,
  broken: 1,
  retreat: 1,
  arrive: 1,
  town: 1,
  contact: 1,
  fight: 0,
  winning: 0,
  losses: 0,
  rest: 0,
};
/** Seconds of silence before a line, by rank. */
const QUIET = [8, 4, 2.5, 0];
/** Seconds before anybody says the same line again. */
const STALE = 45;
/** Picked this often in a row, a unit loses its patience. */
const PATIENCE = 4;
const LOUD = 0.6;
/** How near the middle of the view a fight must be to be overheard. */
const EARSHOT = 0.3;
const EVENTS: Record<string, Situation> = {
  noFuel: "noFuel",
  noWater: "noWater",
  noPasta: "noWater",
  noAmmo: "noAmmo",
  retreat: "retreat",
  arrived: "arrive",
};

type Speaker = Pick<Unit, "id" | "row" | "group" | "side">;
type Near = (x: number, z: number) => number;
/** `english` is there when the words are not. */
export type Spoken = { unit: number; situation: Situation | Report; text: string; english?: string };

export class Barks {
  /** The player's setting, 0 to 1. The game's own volume comes on top. */
  volume = 1;
  /** Called with every line as it is spoken, for a subtitle. */
  onLine: (line: Spoken) => void = () => {};
  /** Somebody else is on the air. Only answers to the player may cut in. */
  held: () => boolean = () => false;
  private readonly session: Session;
  private readonly sound: Sound;
  private quiet = true;
  private stop: (() => void) | null = null;
  private rank = 0;
  private ended = -99;
  private said = new Map<string, number>();
  private patience = { unit: -1, times: 0, at: 0 };
  private states = new Map<number, number>();
  private met = new Map<number, number>();
  /** Has met the enemy, and says so once the alarm is over. */
  private meeting: { unit: Unit; until: number } | null = null;
  private tick = 0;
  private nextFight = 6;

  constructor(session: Session, sound: Sound) {
    this.session = session;
    this.sound = sound;
  }

  get talking() {
    return this.stop !== null;
  }
  /** One of your units speaks, or does not. Orders and picks come from the desk, the rest from `update` and `happen`. */
  say(unit: Speaker, situation: Situation): Spoken | null {
    const { session } = this;
    if (unit.side !== session.side) return null;
    const now = performance.now() / 1000;
    let what = situation;
    if (what === "picked") {
      const p = this.patience;
      const more = p.unit === unit.id && now - p.at < 12;
      this.patience = { unit: unit.id, times: more ? p.times + 1 : 1, at: now };
      if (this.patience.times >= PATIENCE) what = "again";
    }
    if (this.quiet || this.volume === 0 || this.sound.silent) return null;
    const rank = RANK[what];
    if (rank < RANK.picked && (this.held() || this.sound.alarming)) return null;
    if (this.stop ? rank <= this.rank : now - this.ended < QUIET[rank]) return null;

    const voices = voicesOf(session.catalog.units[unit.row]);
    const voice = voices[(unit.row + unit.group) % voices.length];
    const found = this.choose(voice, what, now);
    if (!found) return null;
    const [file, [text, english]] = found;
    this.stop?.();
    this.said.set(file, now);
    this.rank = rank;
    this.stop = this.sound.speak(`barks/${file}.webm`, LOUD * this.volume, () => {
      this.stop = null;
      this.ended = performance.now() / 1000;
    });
    const line = { unit: unit.id, situation: what, text, english };
    this.onLine(line);
    return line;
  }
  /** Any line but the one said last, and none that was said just now. */
  private choose(voice: string, what: Situation, now: number): [file: string, line: Line] | null {
    const place = placeOf(this.session);
    const list = BARKS[voice][what]
      .map((line, i): [string, Line] => [`${voice}-${what}-${i + 1}`, line])
      .filter(([, line]) => fits(line, place));
    const when = (file: string) => this.said.get(file) ?? -999;
    const latest = Math.max(...list.map(([file]) => when(file)));
    const fresh = list.filter(([file]) => (list.length > 1 ? when(file) < latest : now - latest > STALE));
    const from = latest < 0 ? list : fresh;
    return from[(Math.random() * from.length) | 0] ?? null;
  }

  /** Something happened on the map. */
  happen(e: GameEvent) {
    const { session } = this;
    if (e.type === "town" && e.b === session.side) {
      const far = (u: Unit) => Math.hypot(u.x - e.x, u.z - e.z);
      const taker = session.mine.sort((a, b) => far(a) - far(b))[0];
      if (taker && far(taker) < 3) this.say(taker, "town");
    }
    const [what, unit] = [EVENTS[e.type], session.units.get(e.a)];
    if (what && unit) this.say(unit, what);
  }

  /** Every frame. `near` is 1 in the middle of the view and 0 outside it. */
  update(near: Near, muted: boolean, menu: boolean, dt: number) {
    const { session } = this;
    this.quiet = muted || menu || session.watching;
    if (this.quiet) this.stop?.();
    const { tick } = session.hud;
    if (tick < this.tick || menu) {
      this.states.clear();
      this.met.clear();
    }
    if (!session.paused) this.nextFight -= dt;
    if (this.quiet || session.paused || session.over || tick === this.tick) {
      this.tick = tick;
      return;
    }
    this.tick = tick;
    const { states } = session.catalog;
    const now = performance.now() / 1000;
    const fighting: Unit[] = [];
    for (const u of session.units.values()) {
      if (u.side !== session.side) continue;
      const [was, is] = [states[this.states.get(u.id) ?? u.state], states[u.state]];
      this.states.set(u.id, u.state);
      const fights = is === "attacking" || is === "defending";
      const here = near(u.x, u.z) > EARSHOT;
      if (fights && here) fighting.push(u);
      if (was === is) continue;
      if (is === "broken") this.say(u, "broken");
      else if (fights) {
        // A pause in the shooting is no new contact.
        if (here && now - (this.met.get(u.id) ?? -99) > 60) this.meeting = { unit: u, until: now + 4 };
        this.met.set(u.id, now);
      } else if (was === "moving" && is === "resting" && here && Math.random() < 0.3) this.say(u, "rest");
    }
    if (this.meeting && (now > this.meeting.until || this.say(this.meeting.unit, "contact")))
      this.meeting = null;
    if (!fighting.length || this.nextFight > 0) return;
    const u = fighting[(Math.random() * fighting.length) | 0];
    this.nextFight = this.say(u, this.mood(u)) ? 14 + Math.random() * 16 : 2;
  }
  /** How the fight goes for one of those in it. */
  private mood(u: Unit): Situation {
    const attacks = this.session.catalog.states[u.state] === "attacking";
    const at = attacks ? u.goal : u.hex;
    const b = this.session.battles.find((f) => f.hex === at);
    if (!b || b.rounds < 2 || Math.random() < 0.5) return "fight";
    const [ours, theirs] = attacks ? [b.hurtAttacker, b.hurtDefender] : [b.hurtDefender, b.hurtAttacker];
    if (theirs > ours * 1.5) return "winning";
    return ours > theirs * 1.5 ? "losses" : "fight";
  }
}
