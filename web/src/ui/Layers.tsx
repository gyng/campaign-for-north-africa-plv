// Buttons above the small map that paint the whole map, with the key to the colours.
import { Flag, Fuel, Map as Sheet, Mountain, Swords, Truck } from "lucide-react";
import { LAYERS, ORDER } from "../data/layers.ts";
import { useDesk } from "./desk.ts";
import { Icon } from "./kit.tsx";

const SIGNS = { plan: Swords, held: Flag, ground: Mountain, going: Truck, fed: Fuel };

export function Layers() {
  const desk = useDesk();
  // What changed hands in the last week, to the nearest hundred.
  const area = (side: number) =>
    `${(Math.round(desk.session.territory.area(side) / 100) * 100).toLocaleString("en")} km²`;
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
          name="Paper map"
          about="The land as a printed staff map, without weather or miniatures. The layers go over it."
          keys="P"
          on={desk.settings.paper}
          onClick={() => desk.choose({ paper: !desk.settings.paper })}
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
      </nav>
    </section>
  );
}
