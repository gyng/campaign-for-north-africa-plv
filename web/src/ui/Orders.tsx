// The orders for one unit, or the same for everyone picked.
import { Split, Star, Swords, Tent, Undo2 } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { GROUPS, PACES, STANCES } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Choice, Icon, Tip } from "./kit.tsx";

function Detach({ u }: { u: Unit }) {
  const desk = useDesk();
  const can = [u.canArmour, u.canInfantry, u.canGuns, u.canRecon];
  if (!can.some(Boolean)) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="icon"
        data-for="detach"
        title="Send off part of it"
        aria-label="Send off part of it"
      >
        <Split />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="drop" align="end" sideOffset={6}>
          {can.map(
            (ok, i) =>
              ok > 0 && (
                <DropdownMenu.Item key={GROUPS[i]} onSelect={() => desk.send("detach", u.id, i)}>
                  <b>{desk.session.catalog.groups[i]}</b>
                  <small>{GROUPS[i]}</small>
                </DropdownMenu.Item>
              ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** What all of them have, or -1. */
const shared = (units: Unit[], k: "pace" | "stance") =>
  units.every((u) => u[k] === units[0][k]) ? units[0][k] : -1;

export function Orders({ units }: { units: Unit[] }) {
  const desk = useDesk();
  const { hud, side } = desk.session;
  const [u] = units;
  const alone = units.length === 1;
  if (units.every((v) => v.delegated)) return null;
  return (
    <section className="orders">
      <h3>Orders</h3>
      <div className="grid">
        <Choice
          name="Pace"
          keys="R"
          options={PACES}
          value={shared(units, "pace")}
          onPick={(i) => desk.each("pace", i)}
        />
        <Tip text="Stop here and forget earlier orders" keys="H">
          <button className="big" onClick={() => desk.each("halt")}>
            Halt
          </button>
        </Tip>
        <h4>If attacked</h4>
        <Choice
          mark="stance"
          name="If attacked"
          keys="Q Y U"
          options={STANCES}
          value={shared(units, "stance")}
          onPick={(i) => desk.each("stance", i)}
        />
      </div>
      <div className="icons">
        <Icon
          name="Attack"
          about="Then click a place. They push, and fight whoever is there."
          keys={desk.settings.classic ? "A" : "X"}
          on={desk.aiming}
          onClick={() => desk.aim(!desk.aiming)}
        >
          <Swords />
        </Icon>
        {alone && (
          <Icon name="Open a dump here" keys="O" onClick={() => desk.send("found", u.id)}>
            <Tent />
          </Icon>
        )}
        {alone &&
          side === 0 &&
          desk.session.scene.rommel &&
          hud.stage >= desk.session.scene.leaderFrom &&
          hud.rommel !== u.id && (
            <Icon
              name={`Send ${desk.session.theatre.leader} here. Better morale, and orders arrive at once`}
              keys="L"
              onClick={() => desk.send("lead", u.id)}
            >
              <Star />
            </Icon>
          )}
        {units.some((v) => v.parent >= 0) && (
          <Icon mark="join" name="Rejoin the division" keys="J" onClick={() => desk.rejoin()}>
            <Undo2 />
          </Icon>
        )}
        {alone && <Detach u={u} />}
      </div>
    </section>
  );
}
