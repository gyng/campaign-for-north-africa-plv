// The countries on both sides of a campaign: their flags. The names are on the flags.
import { countries } from "../data/flags.ts";
import { useDesk } from "./desk.ts";

export function Parties({ scenario }: { scenario: number }) {
  const { scenarios, theatres } = useDesk().session.catalog;
  const { parties, theatre } = scenarios[scenario];
  /** A flag that two countries share is there once. */
  const shown = (all: ReturnType<typeof countries>) =>
    [...new Set(all.map((c) => c.flag))].map((flag) => ({
      flag,
      name: all.flatMap((c) => (c.flag === flag ? c.name : [])).join(", "),
    }));
  return (
    <span className="parties">
      {parties.map((party, i) => (
        <span key={i}>
          {shown(countries(party, theatres[theatre].key)).map(({ flag, name }) => (
            <span key={name} title={name}>
              {flag === "emu" ? <i>?</i> : <img src={`./flags/${flag}.webp`} alt={name} />}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
