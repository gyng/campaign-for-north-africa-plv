// The tables the war runs on. The numbers come from data/rules.toml, so they are the ones in play.
import { TANK_PAGES } from "../../data/wiki.ts";
import { Errata } from "../Errata.tsx";
import { Wiki } from "../Wiki.tsx";
import { WORKS, percent, workCost } from "../../data/words.ts";
import { useDesk } from "../desk.ts";
import { expect } from "../odds.ts";
import { Table } from "./Table.tsx";

const at = (v: number) => (v > 0 ? `+${v}` : `${v}`.replace("-", "−"));
/** Costs this high mean that nobody gets through. */
const SHUT = 90;
const cost = (v: number) => (v <= 0 || v >= SHUT ? "No way" : v);

export function Rules() {
  const { catalog } = useDesk().session;
  const { rules } = catalog;
  const arms = [
    ["On foot", rules.foot],
    ["Motorised", rules.motor],
    ["Armour", rules.armour],
    ["Reconnaissance", rules.recon],
  ] as const;
  return (
    <div className="columns">
      <section>
        <h3>A round of a fight</h3>
        <p className="dim">
          Both strengths, the ground, defences, morale, numbers and aircraft add up to one difference. Every{" "}
          {catalog.roundSecs} seconds it decides, give or take half:
        </p>
        <Table
          rows={rules.steps}
          id={(s) => s}
          columns={[
            { name: "Difference", number: true, cell: at },
            {
              name: "Attackers lose",
              number: true,
              cell: (s) => `${expect(catalog, s, false).attacker.toFixed(1)}%`,
            },
            {
              name: "Defenders lose",
              number: true,
              cell: (s) => `${expect(catalog, s, false).defender.toFixed(1)}%`,
            },
            { name: "Defenders go", number: true, cell: (s) => percent(expect(catalog, s, false).retreat) },
          ]}
        />
        <p className="dim">
          Told to hold, defenders go about a third as often, and lose {catalog.holdLoss} times as much when
          the difference is against them.
        </p>
      </section>
      <section>
        <h3>Effort and cohesion</h3>
        <Table
          rows={[...arms]}
          id={([name]) => name}
          columns={[
            { name: "Unit", cell: ([name]) => name },
            { name: "Effort in a stage", number: true, cell: ([, v]) => v },
          ]}
        />
        <p className="dim">
          A stage is a little over two days. A push spends effort up to {catalog.push} times as fast. Every
          point beyond what a unit has costs one point of cohesion, and at {at(catalog.brokenAt)} it breaks.
          Rest gives back {catalog.rest} in a stage.
        </p>
      </section>
      <section>
        <h3>Tanks</h3>
        <Table
          rows={catalog.tankRules.slice(1)}
          id={(t) => t.name}
          columns={[
            {
              name: "Tank",
              cell: (t) => (
                <>
                  {t.name} <Wiki page={TANK_PAGES[t.name]} /> <Errata of={t.name} />
                </>
              ),
            },
            { name: "Gun", about: "Against other tanks.", number: true, cell: (t) => t.gun },
            { name: "Armour", about: "Against shells.", number: true, cell: (t) => t.armour },
            { name: "Attack", number: true, cell: (t) => t.attack },
            { name: "Defence", number: true, cell: (t) => t.defence },
            { name: "Fuel", about: "For each step.", number: true, cell: (t) => t.fuel },
            { name: "Wear", about: "How often it breaks down.", number: true, cell: (t) => t.wear },
          ]}
        />
      </section>
      <section>
        <h3>Engineers and patrols</h3>
        <Table
          rows={WORKS.map((w, i) => ({ ...w, i }))}
          id={(w) => w.name}
          columns={[
            { name: "Work", cell: (w) => w.name },
            { name: "Takes", cell: (w) => workCost(catalog, w.i) },
          ]}
        />
        <p className="dim">
          Divisions and brigades have engineers of their own. They work while the unit stands still and nobody
          shoots at it, and stop in rain and storms.
        </p>
      </section>
      <section>
        <h3>Ground</h3>
        <Table
          rows={catalog.terrain}
          id={(t) => t.name}
          columns={[
            { name: "Ground", cell: (t) => t.name },
            {
              name: "On foot",
              about: "Effort for a hex, away from roads.",
              number: true,
              cell: (t) => cost(t.foot),
            },
            {
              name: "On wheels",
              about: "Effort for a hex, away from roads.",
              number: true,
              cell: (t) => cost(t.motor),
            },
            { name: "Wear", about: "How hard it is on tanks.", number: true, cell: (t) => t.wear },
            { name: "Helps defence", about: "Steps of difference.", number: true, cell: (t) => t.shift },
          ]}
        />
      </section>
    </div>
  );
}
