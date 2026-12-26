// Buttons above the small map that paint the whole map, with the key to the colours.
import { Camera, EyeOff, Flag, Fuel, Map as Sheet, Mountain, Plane, Swords, Truck } from "lucide-react";
import { LAYERS, type Layer, layersOf, soils } from "../data/layers.ts";
import { isDesert, sided } from "../data/look.ts";
import { SIDES } from "../data/words.ts";
import type { Session } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Icon, Tip } from "./kit.tsx";
import { MAPS } from "./settings.ts";

const SIGNS = { plan: Swords, held: Flag, ground: Mountain, going: Truck, fed: Fuel, sky: Plane };

const LINES = "Red is a road, dashed red a track, and black with ticks a railway.";
/** The three maps, by name. */
const PRINTED = {
  land: ["Land", "The land itself, without a printed map."],
  both: ["Both", "A staff map of the time, printed over the land."],
  paper: ["Paper", "The staff map alone."],
} as const;

/** The key to a layer, with this theatre's sides and its kinds of ground. */
function keyOf(session: Session, layer: Layer): [colour: string, name: string][] {
  const { catalog } = session;
  if (layer === "ground") {
    const names = catalog.terrain.map((t) => t.name);
    return soils(session.theatre.look, session.core.layer("terrain"), names).map(([c, n]) => [c, n]);
  }
  const own = (name: string) =>
    name.replace(/(the )?Axis/, SIDES[0]).replace(/(the )?Commonwealth/, SIDES[1]);
  const { key } = LAYERS[layer];
  // Lines that speak of the sides come in pairs, and the colours of a pair may change places.
  const pairs = layer === "held" ? 4 : layer === "plan" || layer === "sky" ? 2 : 0;
  return key.map(([colour, name], i) => {
    const pair = key.slice(i - (i % 2), i - (i % 2) + 2).map(([c]) => c);
    return [i < pairs ? sided(pair, i % 2) : colour, own(name)];
  });
}

export function Layers() {
  const desk = useDesk();
  const { map } = desk.settings;
  const { theatre } = desk.session;
  const blue = isDesert(theatre.look) ? "Dashed blue is a dry river bed." : "Blue is water.";
  // What changed hands in the last week, roughly.
  const rough = new Intl.NumberFormat("en", { maximumSignificantDigits: 2 });
  const area = (side: number) => `${rough.format(desk.session.territory.area(side))} km²`;
  const bare = (
    <Icon
      name="Only the land"
      about="Hides the units, the names and the panels."
      keys="F9"
      on={desk.bare}
      onClick={() => desk.set({ bare: !desk.bare })}
    >
      <EyeOff size={16} />
    </Icon>
  );
  // One faint button is the way back.
  if (desk.bare)
    return (
      <section id="layers" aria-label="Map layers">
        <nav>{bare}</nav>
      </section>
    );
  return (
    <section id="layers" aria-label="Map layers">
      {desk.layer && (
        <ul>
          {keyOf(desk.session, desk.layer).map(([colour, name], i) => (
            <li key={name}>
              <i style={{ background: colour }} />
              {name}
              {desk.layer === "held" && i > 1 && <b>{area(i - 2)}</b>}
            </li>
          ))}
        </ul>
      )}
      <div className="maps" role="radiogroup" aria-label="Map">
        <Sheet size={16} aria-hidden />
        {MAPS.map((m) => (
          <Tip key={m} keys="P" text={`${PRINTED[m][1]}${m === "land" ? "" : ` ${LINES} ${blue}`}`}>
            <button role="radio" aria-checked={map === m} onClick={() => desk.choose({ map: m })}>
              {PRINTED[m][0]}
            </button>
          </Tip>
        ))}
      </div>
      <nav>
        {layersOf(desk.session.hud.airfields > 0).map((l) => {
          const Sign = SIGNS[l];
          const on = desk.layer === l;
          return (
            <Icon
              key={l}
              name={LAYERS[l].name}
              about={LAYERS[l].about}
              keys="Z"
              on={on}
              onClick={() => desk.set({ layer: on ? null : l })}
            >
              <Sign size={16} />
            </Icon>
          );
        })}
        <Icon
          name="Camera"
          about="Take photographs, without counters, names or panels."
          keys="F8"
          onClick={() => desk.set({ photo: true })}
        >
          <Camera size={16} />
        </Icon>
        {bare}
      </nav>
    </section>
  );
}
