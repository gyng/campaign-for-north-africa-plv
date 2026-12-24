// Your units, one to a line.
import { STATES, days, mention, percent, whereabouts } from "../../data/words.ts";
import type { Unit } from "../../sim/session.ts";
import { useDesk } from "../desk.ts";
import { Rich } from "../Rich.tsx";
import { Led } from "./Led.tsx";
import { Went } from "./Went.tsx";
import { type Column, Table } from "./Table.tsx";

const one = (v: number) => v.toFixed(1);
const plus = (v: number) => `${v > 0 ? "+" : ""}${v.toFixed(1)}`;

export function Units() {
  const desk = useDesk();
  const { session } = desk;
  const { catalog } = session;
  const { carry } = catalog.rules;
  const go = (u: Unit) => {
    desk.set({ hood: false, menu: false });
    desk.pick(u.id);
    desk.goTo(u.x, u.z);
  };
  const columns: Column<Unit>[] = [
    {
      name: "Unit",
      cell: (u) => (
        <span className="led">
          <Led u={u} />
          <button onClick={() => go(u)}>
            <Rich text={mention(u.id)} />
          </button>
        </span>
      ),
    },
    { name: "Where", cell: (u) => whereabouts(session, u) },
    { name: "Doing", cell: (u) => STATES[catalog.states[u.state]] },
    {
      name: "Strength",
      about: "What is left of its men and weapons.",
      number: true,
      cell: (u) => (
        <Went row={session.tracks.of(`strength:${u.id}`)} range={[0, 1]} text={percent} now={u.strength} />
      ),
    },
    {
      name: "Attack",
      about: "Steps it brings to an attack, before shelling.",
      number: true,
      cell: (u) => one(u.attack),
    },
    {
      name: "Defence",
      about: "Steps it brings when attacked. Half without water.",
      number: true,
      cell: (u) => one(u.defence),
    },
    {
      name: "Anti-tank",
      about: "Fire that knocks out tanks each round, before their armour.",
      number: true,
      cell: (u) => one(u.antiTank),
    },
    {
      name: "Cohesion",
      about: `At ${catalog.brokenAt} it breaks. A rested unit gets back ${catalog.rest} a stage, up to 0. Winning a fight adds ${catalog.win}, up to ${catalog.best}.`,
      number: true,
      cell: (u) => (
        <Went
          row={session.tracks.of(`cohesion:${u.id}`)}
          range={[catalog.brokenAt, catalog.best]}
          text={plus}
          now={u.cohesion}
        />
      ),
    },
    {
      name: "Morale",
      about: `Its own, and a sixth of its cohesion, or a fifth below 0.${session.theatre.leader && ` ${session.theatre.leader} adds ${catalog.rommel}.`} Never beyond 4 or -4. In a fight the difference counts.`,
      number: true,
      cell: (u) => plus(u.spirit),
    },
    {
      name: "Dug in",
      about: "Steps against an attacker. One after a stage of standing still, two after three.",
      number: true,
      cell: (u) => u.dug,
    },
    {
      name: "Effort",
      about: `Left, of what it has for a stage. A round of attack takes ${catalog.attackEffort}, of defence ${catalog.defendEffort}. What it lacks comes off its cohesion.`,
      number: true,
      cell: (u) => `${Math.round(u.allowance - u.effort)} of ${u.allowance}`,
    },
    {
      name: "Fuel",
      about: "How long it can march on what it carries.",
      number: true,
      cell: (u) => (u.burns > 0 ? days(u.fuel * carry[0]) : "None needed"),
    },
    {
      name: "Ammunition",
      about: "Rounds of a fight it has shells for.",
      number: true,
      cell: (u) => `${Math.floor(u.ammo * carry[1])} rounds`,
    },
    { name: "Stores", about: "How long they last.", number: true, cell: (u) => days(u.stores * carry[2]) },
    {
      name: "Water",
      about: "How long it lasts. Half as long in the heat. Italian battalions need more, for the pasta.",
      number: true,
      cell: (u) => days(u.water * carry[3]),
    },
  ];
  return <Table rows={desk.order()} id={(u) => u.id} columns={columns} />;
}
