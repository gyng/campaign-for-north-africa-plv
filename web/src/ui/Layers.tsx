// Buttons above the small map that paint the whole map, with the key to the colours.
import { EyeOff, Flag, Fuel, Map as Sheet, Mountain, Swords, Truck } from "lucide-react";
import { LAYERS, ORDER } from "../data/layers.ts";
import { useDesk } from "./desk.ts";
import { Icon } from "./kit.tsx";
import { MAPS } from "./settings.ts";

const SIGNS = { plan: Swords, held: Flag, ground: Mountain, going: Truck, fed: Fuel };

const LINES =
  "Red is a road, dashed red a track, and black with ticks a railway. Dashed blue is a dry river bed.";
/** What the button says for the map in view. */
const PRINTED = {
  land: ["Printed map", "Lays a staff map of the time over the land. Once more for the paper alone."],
  both: ["Printed over the land", `${LINES} Once more for the paper alone.`],
  paper: ["Paper map", `${LINES} Once more for the land itself.`],
} as const;

export function Layers() {
  const desk = useDesk();
  const { map } = desk.settings;
  // What changed hands in the last week, to the nearest hundred.
  const area = (side: number) =>
    `${(Math.round(desk.session.territory.area(side) / 100) * 100).toLocaleString("en")} km²`;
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
          {LAYERS[desk.layer].key.map(([colour, name], i) => (
            <li key={name}>
              <i style={{ background: colour }} />
              {name}
              {desk.layer === "held" && i > 1 && <b>{area(i - 2)}</b>}
            </li>
          ))}
        </ul>
      )}
      <nav>
        <Icon
          name={PRINTED[map][0]}
          about={PRINTED[map][1]}
          keys="P"
          on={map !== "land"}
          onClick={() => desk.choose({ map: MAPS[(MAPS.indexOf(map) + 1) % MAPS.length] })}
        >
          <Sheet size={16} />
        </Icon>
        {ORDER.map((l) => {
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
        {bare}
      </nav>
    </section>
  );
}
