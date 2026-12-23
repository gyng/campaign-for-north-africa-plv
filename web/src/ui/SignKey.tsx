// What the signs on the counters mean, for the armies of this campaign.
import type { Face } from "../render/face.ts";
import { useDesk } from "./desk.ts";
import { Errata } from "./Errata.tsx";
import { icon } from "./sign.ts";

const ARMS: [Face["symbol"], string][] = [
  ["armour", "Tanks"],
  ["motor", "Infantry in trucks"],
  ["foot", "Infantry on foot"],
  ["recon", "Reconnaissance"],
  ["guns", "Guns"],
];
const SIZES = [
  ["XX", "Division"],
  ["X", "Brigade"],
  ["III", "Regiment"],
  ["II", "Battalion"],
];
export function SignKey() {
  const { settings, session } = useDesk();
  const { signs } = settings;
  const all = [...new Set(session.catalog.units.map((u) => u.nation))];
  // The rest are the same for everyone.
  const nations = signs === "period" ? all : all.slice(0, 1);
  const boxes = signs === "nato" || signs === "american";
  const row = (name: string, symbol: Face["symbol"], size: string) => (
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
      <h3>Signs on the counters {signs !== "nato" && <Errata of="Period signs" />}</h3>
      <dl className="keys signs">
        {ARMS.map(([symbol, name]) => row(name, symbol, "XX"))}
        {!boxes && SIZES.map(([size, name]) => row(name, "foot", size))}
        {boxes && (
          <div>
            <dt>XX, X, III, II</dt>
            <dd>Division, brigade, regiment, battalion</dd>
          </div>
        )}
      </dl>
    </section>
  );
}
