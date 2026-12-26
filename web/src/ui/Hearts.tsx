// Whom the people are for, and how much patience is left at home, under the date: what a war without a front is decided by.
import { shares } from "../data/look.ts";
import { percent, sideName } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";

function Bar({ name, share, fill, about }: { name: string; share: number; fill: string; about: string }) {
  return (
    <Tip text={about}>
      <div tabIndex={0}>
        <span>{name}</span>
        <b style={{ background: fill }} />
        <span>{percent(share)}</span>
      </div>
    </Tip>
  );
}

export function Hearts() {
  const { session } = useDesk();
  const { mood, patience } = session.hud;
  if (mood < 0) return null;
  return (
    <div id="hearts">
      <Bar
        name="People"
        fill={shares(session.theatre.nations, Math.round(mood * 100))}
        share={mood}
        about={`${percent(mood)} of the people are for ${sideName(0)}. Troops who stay and towns that are held win trust, slowly. Shells and bombs near houses lose it, whoever fires them. A side finds recruits and shelter where people are for it. The map of who holds what shows every district.`}
      />
      <Bar
        name="Patience"
        fill={`linear-gradient(90deg, #d9a93f ${Math.round(patience * 100)}%, #0007 0)`}
        share={patience}
        about="How long the country that sent the army goes on with the war. It falls with every season and with every one of its soldiers lost. The better ends need some of it on the last day."
      />
    </div>
  );
}
