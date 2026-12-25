// The orders for one unit, or the same for everyone picked.
import { Helicopter, Shovel, Split, Star, Swords, Tent, Undo2, X } from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { WILD_STANCES, isWild, leadsWild } from "../data/wild.ts";
import { GROUPS, PACES, STANCES, WORKS, percent, workCost } from "../data/words.ts";
import type { Unit } from "../sim/session.ts";
import { useDesk } from "./desk.ts";
import { Choice, Icon, Tip } from "./kit.tsx";

function Detach({ u }: { u: Unit }) {
  const desk = useDesk();
  const emus = leadsWild(desk.session);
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
                  <b>{emus ? `Part ${"ABCD"[i]}` : desk.session.catalog.groups[i]}</b>
                  <small>{emus ? "They go another way, and eat there" : GROUPS[i]}</small>
                </DropdownMenu.Item>
              ),
          )}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

/** What its engineers and patrols can do where it stands. */
function Work({ u }: { u: Unit }) {
  const desk = useDesk();
  const can = WORKS.map((w, i) => ({ ...w, i })).filter(({ i }) => (u.can >> i) & 1);
  if (!can.length || u.work >= 0) return null;
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger
        className="icon"
        data-for="work"
        title="Engineers and patrols"
        aria-label="Engineers and patrols"
      >
        <Shovel />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content className="drop works" align="end" sideOffset={6}>
          {can.map(({ i, name, about }) => (
            <DropdownMenu.Item key={name} onSelect={() => desk.send("work", u.id, i)}>
              <b>{name}</b>
              <small>
                {about}. {workCost(desk.session.catalog, i)}
              </small>
            </DropdownMenu.Item>
          ))}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
/** The work that is going on, how far it is, and a way to stop it. */
export function AtWork({ u }: { u: Unit }) {
  const desk = useDesk();
  if (u.work < 0) return null;
  return (
    <p className="at-work">
      <span>
        {WORKS[u.work].now} <small>{percent(u.done)}</small>
      </span>
      <progress value={u.done} />
      {!desk.session.watching && !u.delegated && (
        <button className="icon" aria-label="Stop this work" onClick={() => desk.send("work", u.id, -1)}>
          <X />
        </button>
      )}
    </p>
  );
}

/** What all of them have, or -1. */
const shared = (units: Unit[], k: "pace" | "stance") =>
  units.every((u) => u[k] === units[0][k]) ? units[0][k] : -1;

export function Orders({ units }: { units: Unit[] }) {
  const desk = useDesk();
  const { session } = desk;
  const { hud, side } = session;
  const emus = leadsWild(session);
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
        <h4>{isWild(session) && !emus ? "When emus come" : "If attacked"}</h4>
        <Choice
          mark="stance"
          name="If attacked"
          keys="Q Y U"
          options={isWild(session) ? WILD_STANCES[emus ? 1 : 0] : STANCES}
          value={shared(units, "stance")}
          onPick={(i) => desk.each("stance", i)}
        />
      </div>
      <div className="icons">
        <Icon
          name="Attack"
          about={
            emus
              ? "Then click a place. They run there. Nobody has seen them attack anything but wheat."
              : "Then click a place. They push, and fight whoever is there."
          }
          keys={desk.settings.classic ? "A" : "X"}
          on={desk.aiming}
          onClick={() => desk.aim(!desk.aiming)}
        >
          <Swords />
        </Icon>
        {hud.helis >= 1 && units.some((v) => v.tanks + v.cars <= 0) && (
          <Icon
            name="Fly by helicopter"
            about="Then click a place away from the enemy. While they fly men, they bring no shells to any dump. They lift infantry and guns, and no vehicles."
            on={desk.flying}
            onClick={() => desk.lift(!desk.flying)}
          >
            <Helicopter />
          </Icon>
        )}
        {alone && !emus && (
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
        {alone && <Work u={u} />}
        {alone && <Detach u={u} />}
      </div>
    </section>
  );
}
