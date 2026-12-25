// The countries on both sides of a campaign: their flags, and with room for them their names.
import { countries } from "../data/flags.ts";
import { useDesk } from "./desk.ts";

export function Parties({ scenario, named = false }: { scenario: number; named?: boolean }) {
  const { scenarios, theatres } = useDesk().session.catalog;
  const { parties, theatre } = scenarios[scenario];
  /** Without names a flag that two countries share is there once. */
  const shown = (all: ReturnType<typeof countries>) =>
    named
      ? all
      : [...new Set(all.map((c) => c.flag))].map((flag) => ({
          flag,
          name: all.flatMap((c) => (c.flag === flag ? c.name : [])).join(", "),
        }));
  return (
    <span className={named ? "parties named" : "parties"}>
      {parties.map((party, side) => (
        <span key={side}>
          {shown(countries(party, theatres[theatre].key)).map(({ flag, name }) => (
            <span key={name} title={named ? undefined : name}>
              {flag === "emu" ? <i>?</i> : <img src={`./flags/${flag}.webp`} alt={named ? "" : name} />}
              {named && name}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
