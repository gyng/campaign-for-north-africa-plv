// How much of the wheat still stands, under the date: what a war about wheat is decided by.
import { harvest, isWild } from "../data/wild.ts";
import { percent } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Tip } from "./kit.tsx";

export function Wheat() {
  const { session } = useDesk();
  if (!isWild(session)) return null;
  const left = harvest(session);
  const farms = session.catalog.towns.filter((t, i) => t.wheat > 0 && session.towns[i].wheat > 0.02).length;
  return (
    <Tip
      text={
        <>
          {percent(left)} of the wheat still stands, on {farms} farms.
          <br />
          On the last day half of it decides who has won. The more there is on your side of the mark, the
          better the end.
        </>
      }
    >
      <div id="wheat" tabIndex={0}>
        <span>Wheat</span>
        <b style={{ "--v": left } as React.CSSProperties} />
        <span>{percent(left)}</span>
      </div>
    </Tip>
  );
}
