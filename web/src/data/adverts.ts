// Which advertisements stand in the newspaper of a week. Some answer to how the war goes.
import type { Press } from "../lang/press/press.ts";
import type { Session } from "../sim/session.ts";
import { type Advert, GOODS, needs } from "./goods.ts";
import { GOODS_1931 } from "./thirties.ts";
import type { Style } from "./paper.ts";
import { isThin, shortest } from "./stock.ts";
import { WILD_GOODS, isWild } from "./wild.ts";
import { fullName, nearest } from "./words.ts";

/** How many there are, without the small print. */
const COUNT = 5;

/** Those that only this week could bring. */
function timely(s: Session, style: Style, press: Press): Advert[] {
  const { men, thin, drivers, rain, apply } = needs(style);
  const out: Advert[] = [];
  const weak = (s.watching ? [] : s.mine).toSorted((a, b) => a.strength - b.strength)[0];
  if (weak && weak.strength < 0.75)
    out.push({ kit: "black", firm: press.unit(fullName(s, weak.id)), line: men[0], text: men[1] });
  const dump = [...s.dumps.values()].find((d) => (s.watching || d.side === s.side) && isThin(d));
  if (dump) {
    const [firm, line, text] = thin[shortest(dump).row % thin.length](press.town(nearest(s, dump).name));
    out.push({ kit: "framed", art: "tin", firm, line, text });
  }
  const { idle, trucks } = s.hud;
  if (trucks > 0 && idle / trucks < 0.2) {
    const [firm, line, text] = drivers(idle, trucks);
    out.push({ kit: "star", art: "lorry", firm, line, text, price: apply });
  }
  if (s.hud.sky > 1) {
    const [firm, line, text] = rain;
    out.push({ kit: "black", art: "umbrella", firm, line, text });
  }
  return out;
}

export function adverts(s: Session, style: Style, number: number, press: Press): Advert[] {
  const now = isWild(s) ? [] : timely(s, style, press).slice(0, 2);
  const shelf =
    (isWild(s) && !s.watching && WILD_GOODS[s.side]) ||
    (s.theatre.look === "maple" && !s.watching && GOODS_1931[style]) ||
    GOODS[style];
  const rest = Array.from({ length: COUNT - now.length }, (_, i) => shelf[(number * 3 + i) % shelf.length]);
  return [...now, ...rest];
}
