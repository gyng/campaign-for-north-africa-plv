// What the signs on the counters mean, for the armies of this campaign.
import { echelon } from "../data/words.ts";
import { type Arm, styleOf } from "../render/signs.ts";
import { useDesk } from "./desk.ts";
import { Errata } from "./Errata.tsx";
import { icon } from "./sign.ts";

const ARMS: [Arm, string][] = [
  ["armour", "Tanks"],
  ["motor", "Infantry in trucks"],
  ["foot", "Infantry on foot"],
  ["recon", "Reconnaissance"],
  ["guns", "Guns"],
];
const SIZES = [
  ["XXXX", "Army"],
  ["XXX", "Corps"],
  ["XX", "Division"],
  ["X", "Brigade"],
  ["III", "Regiment"],
  ["II", "Battalion"],
  ["I", "Company"],
];
export function SignKey() {
  const { settings, session } = useDesk();
  const { signs } = settings;
  const all = [...new Set(session.catalog.units.map((u) => u.nation))];
  // Armies and corps only where there are some.
  const big = session.catalog.units.some(
    (u) => echelon(u.name, 0).length > 2 && echelon(u.name, 0) !== "III",
  );
  const small = session.catalog.units.some((u) => echelon(u.name, 0) === "I");
  const sizes = SIZES.slice(big ? 0 : 2, small ? undefined : -1);
  // The rest are the same for everyone.
  // Armies that share their signs need them only once.
  const styles = all.map(styleOf);
  const nations =
    signs === "period" ? all.filter((_, i) => styles.indexOf(styles[i]) === i) : all.slice(0, 1);
  const plain = signs === "nato" || (signs === "period" && styles.every((s) => s === "nato"));
  const boxes = plain || signs === "american";
  const row = (name: string, symbol: Arm, size: string) => (
    <div key={name}>
      <dt>
        {nations.map((nation) => (
          // Our own drawing, with nothing in it that anybody typed.
          <span key={nation} dangerouslySetInnerHTML={{ __html: icon({ signs, nation, symbol, size }) }} />
        ))}
      </dt>
      <dd>{name}</dd>
    </div>
  );
  return (
    <section>
      <h3>Signs on the counters {!plain && <Errata of="Period signs" />}</h3>
      <dl className="keys signs">
        {ARMS.map(([symbol, name]) => row(name, symbol, big ? "XXX" : "XX"))}
        {!boxes && sizes.map(([size, name]) => row(name, "foot", size))}
        {boxes && (
          <div>
            <dt>{sizes.map(([size]) => size).join(", ")}</dt>
            <dd>{sizes.map(([, name], i) => (i ? name.toLowerCase() : name)).join(", ")}</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
