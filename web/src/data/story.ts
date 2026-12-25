// The war told as a story, for somebody who only watches: what each side is after, which fights matter and why, and how
// they end. It reads the same generals and events as the rest of the page, and the sim knows nothing of it.
import type { Battle, GameEvent, Mind, Session, Unit } from "../sim/session.ts";
import { DAYS, does, mention, nearest, period, periodDays, sideName } from "./words.ts";

export type Beat = {
  id: number;
  stage: number;
  part: number;
  text: string;
  /** Why it matters, or how it came to that. */
  why: string;
  /** Whose good news it is, or -1. */
  side: number;
  /** 3 turns the war, 2 is worth a look, 1 is for the list. */
  weight: 1 | 2 | 3;
  x: number;
  z: number;
  at: boolean;
};
type Fight = { side: number; told: boolean; missed: number; b: Battle; name: string; town: number };

const AND = new Intl.ListFormat("en-GB");
const list = (all: string[]) => AND.format(all);
const capital = (text: string) => text[0].toUpperCase() + text.slice(1);
/** After so many times nobody turns the camera for a town that changes hands again, unless the war is about it. */
const OFTEN = 3;
/** Seconds between two looks at the war, and looks without a round after which a fight is over. */
const LOOK = 1;
const GONE = 3;
/** Stages before a side's new plan, or a new end to the war, is told again. */
const PLAN = 4;
const MOST = 160;
/** Points on which a town matters enough to tell of any fight for it. */
export const MATTERS = 4;

export class Story {
  beats: Beat[] = [];
  /** What the war would come to if it ended now. */
  standing = "";
  private minds: Mind[] = [];
  private wait = 0;
  private fights = new Map<number, Fight>();
  private flips = new Map<number, number[]>();
  private took = new Map<number, string[]>();
  private begun = new Map<number, number>();
  private lost: [number, number] = [0, 0];
  private aims: { town: number; stage: number }[] = [];
  private ends = { now: 0, stage: 0 };
  private week = 0;
  private short = new Map<number, number>();

  reset() {
    const fresh = new Story();
    Object.assign(this, fresh);
  }

  private tell(s: Session, b: Partial<Beat> & Pick<Beat, "text" | "weight">) {
    const { stage, part } = s.hud;
    const id = (this.beats.at(-1)?.id ?? 0) + 1;
    this.beats.push({ why: "", side: -1, x: 0, z: 0, at: b.x !== undefined, ...b, id, stage, part });
    if (this.beats.length > MOST) this.beats.shift();
  }

  /** How much a town means to the war, from 1 for a village to about 11. */
  stake(s: Session, town: number) {
    const { size, port } = s.catalog.towns[town];
    const wanted = this.minds.some((m) => m.take.includes(town));
    const kept = this.minds.some((m) => m.keep.includes(town));
    return size + (port > 0 ? 2 : 0) + (wanted ? 4 : 0) + (kept ? 2 : 0);
  }
  /** Why a town matters, in a sentence, or nothing. */
  matter(s: Session, town: number, side = -1) {
    const { port } = s.catalog.towns[town];
    const all = this.minds.filter((m) => m.take.includes(town));
    const wants = all.find((m) => m.side === side) ?? all[0];
    const keeps = this.minds.find((m) => m.keep.includes(town));
    if (wants && wants.now < 0 && wants.best > 0) return `${capital(does(wants.side, "need"))} it to win.`;
    if (wants) return `It would better the end for ${sideName(wants.side)}.`;
    if (keeps) return `${capital(sideName(keeps.side))} cannot afford to lose it.`;
    return port > 0 ? "Supplies can land in its port." : "";
  }

  hear(s: Session, e: GameEvent) {
    const spot = { x: e.x, z: e.z };
    const near = () => nearest(s, e).name;
    if (e.type === "town") this.falls(s, e);
    if (e.type === "happened") {
      const { tell, good, placed } = s.catalog.happenings[e.a];
      this.tell(s, { text: tell, side: good > 1 ? -1 : good, weight: 3, ...(placed ? spot : {}) });
    }
    if (e.type === "destroyed" || e.type === "surrendered") {
      const side = s.catalog.units[s.names.get(e.a)?.row ?? -1]?.side ?? 0;
      this.lost[side]++;
      const took = this.took.get(e.a);
      const how = e.type === "destroyed" ? "is destroyed" : "surrenders";
      const why = took
        ? `It had taken ${list([...new Set(took)].slice(-3))}.`
        : this.lost[side] > 1
          ? `${capital(sideName(side))} ${does(side, "have", true)} now lost ${this.lost[side]} units.`
          : "";
      this.tell(s, {
        text: `${mention(e.a)} ${how} near ${near()}.`,
        why,
        side: 1 - side,
        weight: 3,
        ...spot,
      });
    }
    if (e.type === "arrived") {
      const last = this.beats.at(-1);
      const text = `${mention(e.a)} arrives at ${near()}.`;
      if (last?.weight === 1 && last.stage === s.hud.stage && last.text.endsWith(`at ${near()}.`)) {
        const others = last.text.replace(/ (arrives|arrive) at .*$/, "").replace(" and ", ", ");
        last.text = `${others} and ${mention(e.a)} arrive at ${near()}.`;
      } else this.tell(s, { text, weight: 1, ...spot });
    }
    if (["noFuel", "noAmmo", "noFood", "noWater"].includes(e.type)) {
      if (s.hud.stage - (this.short.get(e.a) ?? -99) < PLAN * 2) return;
      this.short.set(e.a, s.hud.stage);
      const what = { noFuel: "fuel", noAmmo: "ammunition", noFood: "food", noWater: "water" }[e.type];
      const u = s.units.get(e.a);
      const why = u && s.fightOf(u) ? "It is in the middle of a fight." : "";
      this.tell(s, { text: `${mention(e.a)} runs out of ${what} near ${near()}.`, why, weight: 1, ...spot });
    }
  }

  private falls(s: Session, e: GameEvent) {
    const [town, side] = [e.a, e.b];
    const { name } = s.catalog.towns[town];
    const flips = [...(this.flips.get(town) ?? []), side];
    this.flips.set(town, flips);
    const takers = [...s.units.values()].filter(
      (u) => u.side === side && Math.hypot(u.x - e.x, u.z - e.z) < 0.8,
    );
    for (const u of takers) this.took.set(u.id, [...(this.took.get(u.id) ?? []), name]);
    const mind = this.minds.find((m) => m.side === side);
    const left = mind?.take.filter((t) => t !== town && s.towns[t]?.side !== side) ?? [];
    const names = left.map((t) => s.catalog.towns[t].name);
    const needed = mind?.take.includes(town);
    const [stake, matter] = [this.stake(s, town), this.matter(s, town)];
    const why =
      flips.length > 2
        ? `It has changed hands ${flips.length} times.`
        : needed && names.length
          ? `${capital(does(side, "want"))} ${list(names.slice(0, 3))} next.`
          : needed
            ? "That is all it was after."
            : this.minds.some((m) => m.side !== side && m.keep.includes(town))
              ? `${capital(sideName(1 - side))} could not afford to lose it.`
              : matter && s.catalog.towns[town].port > 0
                ? "Supplies can land in its port."
                : takers[0]
                  ? `${mention(takers[0].id)} goes in first.`
                  : "";
    const back = flips.length > 1 ? " back" : "";
    this.tell(s, {
      text: `${capital(does(side, "take"))} ${name}${back}.`,
      why,
      side,
      weight: flips.length > OFTEN ? (needed ? 2 : 1) : stake >= MATTERS ? 3 : 2,
      x: e.x,
      z: e.z,
    });
  }

  /** Looks at the war as it stands. Called every frame, and does something once a second. */
  update(s: Session, dt: number) {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = LOOK;
    this.minds = s.minds();
    this.open(s);
    this.fighting(s);
    this.plans(s);
    this.weekly(s);
  }
  private open(s: Session) {
    if (this.beats.length || !s.scene.about) return;
    this.tell(s, { text: s.scene.about, weight: 2 });
    this.week = Math.floor((s.hud.stage * DAYS) / periodDays());
  }

  private fighting(s: Session) {
    for (const f of this.fights.values()) f.missed++;
    for (const b of s.battles) {
      const key = b.hex * 2 + b.side;
      let f = this.fights.get(key);
      if (!f) {
        const town = s.towns.findIndex((t) => t.hex === b.hex);
        const name = town < 0 ? nearest(s, b).name : s.catalog.towns[town].name;
        f = { side: b.side, told: false, missed: 0, b, name, town };
        this.fights.set(key, f);
      }
      f.b = b;
      f.missed = 0;
      if (!f.told && b.rounds > 0) this.begins(s, f);
    }
    for (const [key, f] of this.fights)
      if (f.missed >= GONE) {
        this.fights.delete(key);
        this.over(s, f);
      }
  }
  private begins(s: Session, f: Fight) {
    const { b } = f;
    const by = s.attackers(b).filter((u) => u.side === b.side);
    const held = holders(s, b);
    const stake = f.town < 0 ? 0 : this.stake(s, f.town);
    if (!by.length || !held.length || (stake < MATTERS && by.length + held.length < 4)) return;
    f.told = true;
    // A fight that stops for a day and goes on is the same one.
    const last = this.begun.get(b.hex) ?? -99;
    this.begun.set(b.hex, s.hud.stage);
    if (s.hud.stage - last < PLAN) return;
    const who =
      by.length > 1
        ? `${mention(by[0].id)} and ${by.length - 1} more attack`
        : `${mention(by[0].id)} attacks`;
    const text =
      f.town < 0
        ? `${who} ${mention(held[0].id)} near ${f.name}.`
        : `The fight for ${f.name} begins. ${who} ${mention(held[0].id)}.`;
    this.tell(s, {
      text,
      why: this.odds(s, f),
      side: b.side,
      weight: stake >= MATTERS ? 2 : 1,
      x: b.x,
      z: b.z,
    });
  }
  /** What is at stake, and what decides it. */
  private odds(s: Session, f: Fight) {
    const matter = f.town < 0 ? "" : `${this.matter(s, f.town)} `;
    const tell = (text: string) => `${matter}${text}`.trim();
    const { ground, dug, spirit, size, air, edge } = f.b;
    const help = Object.entries({
      "the ground": -ground,
      "their defences": -dug,
      "better morale": -spirit,
      "their numbers": -size,
    }).toSorted((a, b) => b[1] - a[1])[0];
    if (edge > 3)
      return tell(`The attackers are much stronger${air > 1 ? ", and have aircraft over them" : ""}.`);
    const many = help[0].startsWith("their");
    if (help[1] >= 1) return tell(`${capital(help[0])} ${many ? "help" : "helps"} the defenders.`);
    return tell("It could go either way.");
  }
  private over(s: Session, f: Fight) {
    const { b } = f;
    if (!f.told || b.rounds < 2) return;
    // Where the attackers won, the town that falls or the unit that goes tells it.
    if (f.town >= 0 ? s.towns[f.town].side === b.side : !holders(s, b).length) return;
    const [a, d] = [Math.round(b.hurtAttacker), Math.round(b.hurtDefender)];
    this.tell(s, {
      text: f.town < 0 ? `The attack near ${f.name} is beaten off.` : `${f.name} holds out.`,
      why: `After ${b.rounds} rounds the attackers have lost ${a}%, the defenders ${d}%.`,
      side: 1 - b.side,
      weight: f.town >= 0 && this.stake(s, f.town) >= MATTERS ? 2 : 1,
      x: b.x,
      z: b.z,
    });
  }

  /** Where each side sends most of its units, and what the end would be. */
  private plans(s: Session) {
    const { stage } = s.hud;
    for (const m of this.minds) {
      const sent = new Map<number, number>();
      for (const n of m.notes) {
        const town = s.towns.findIndex((t) => t.hex === n.task);
        if (town >= 0 && s.towns[town].side !== m.side) sent.set(town, (sent.get(town) ?? 0) + 1);
      }
      const [aim] = [...sent].toSorted((a, b) => b[1] - a[1]);
      const was = this.aims[m.side];
      if (!aim || aim[1] < 2 || was?.town === aim[0] || stage - (was?.stage ?? -PLAN) < PLAN) continue;
      this.aims[m.side] = { town: aim[0], stage };
      const t = s.towns[aim[0]];
      const text = `${capital(does(m.side, "turn"))} to ${s.catalog.towns[aim[0]].name}, with ${aim[1]} units.`;
      this.tell(s, { text, why: this.matter(s, aim[0], m.side), side: m.side, weight: 2, x: t.x, z: t.z });
    }
    const [m] = this.minds;
    const { endings } = s.scene;
    if (!m?.now || !endings.length) return;
    const text = endings[[3, 2, 1, -1, -2, -3].indexOf(m.side ? -m.now : m.now)] ?? "";
    this.standing = text;
    if (this.ends.now && this.ends.now !== m.now && stage - this.ends.stage >= PLAN) {
      const better = m.now > this.ends.now ? m.side : 1 - m.side;
      this.tell(s, {
        text: `The war tips towards ${sideName(better)}.`,
        why: `If it ended now: ${text}`,
        side: better,
        weight: 2,
      });
      this.ends = { now: m.now, stage };
    } else if (!this.ends.now) this.ends = { now: m.now, stage };
  }
  private weekly(s: Session) {
    const week = Math.floor((s.hud.stage * DAYS) / periodDays());
    if (week <= this.week) return;
    this.week = week;
    const held = [0, 1].map((side) => s.towns.filter((t) => t.side === side).length);
    const [a, b] = this.lost;
    this.tell(s, {
      text: `${capital(period())} ${week + 1}. ${capital(does(0, "hold"))} ${held[0]} towns, and ${sideName(1)} ${held[1]}.`,
      why: a + b ? `Units lost so far: ${a} and ${b}.` : "Neither side has lost a whole unit yet.",
      weight: 1,
    });
  }
}

/** Those who hold the place that is attacked. */
export const holders = (s: Session, b: { hex: number; side: number }): Unit[] =>
  [...s.units.values()].filter((u) => u.hex === b.hex && u.side !== b.side);
