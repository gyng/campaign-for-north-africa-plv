// A war that is over, being looked at again. The map draws it, and the line of time steers it.
import { Film } from "../sim/film.ts";
import type { Session } from "../sim/session.ts";

/** Seconds that the whole war takes: some for each still, but no less and no more than this. */
const [EACH, LEAST, MOST] = [0.13, 16, 80];
export const PACES = [1, 2, 4] as const;

export class Reel {
  readonly film: Film;
  time: number;
  playing = true;
  /** A row of `PACES`. */
  pace = 0;

  constructor(session: Session) {
    this.film = new Film(session);
    this.time = this.film.start;
  }
  private get long() {
    return this.film.end - this.film.start;
  }
  advance(dt: number) {
    if (!this.playing) return;
    const seconds = Math.min(Math.max(this.film.stills.length * EACH, LEAST), MOST);
    this.time += (this.long / seconds) * PACES[this.pace] * dt;
    if (this.time < this.film.end) return;
    this.time = this.film.end;
    this.playing = false;
  }
  /** Goes on, or from the start when it is at its end. */
  toggle() {
    if (!this.playing && this.time >= this.film.end) this.time = this.film.start;
    this.playing = !this.playing;
  }
  seek(time: number) {
    this.time = Math.min(Math.max(time, this.film.start), this.film.end);
  }
  /** To the next town of note that fell, or the one before. */
  jump(way: 1 | -1) {
    const times = this.film.turns.filter((t) => t.big).map((t) => t.time);
    const next =
      way > 0
        ? times.find((t) => t > this.time + 0.01)
        : times.findLast((t) => t < this.time - this.long * 0.012);
    this.seek(next ?? (way > 0 ? this.film.end : this.film.start));
  }
}
