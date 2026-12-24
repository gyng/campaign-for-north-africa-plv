// The dev menu, for making and testing the game: buttons, and a console for everything else. The map stays in reach.
import { X } from "lucide-react";
import { Tabs } from "radix-ui";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SKIES } from "../../data/words.ts";
import { SPEEDS } from "../../sim/session.ts";
import { useDesk } from "../desk.ts";
import { Choice, Icon, Switch, Tip } from "../kit.tsx";
import type { Start } from "../NewWar.tsx";
import { barred, COMMANDS, type Dev as Host, obey, offers } from "./commands.ts";

type Line = { id: number; text: string; tone: "said" | "bad" | "" };
/** Lines kept, and suggestions shown. */
const [LINES, OFFERS] = [300, 8];
/** They outlive the panel, which is often closed and opened. */
const past: { lines: Line[]; typed: string[]; tab: string; ids: number } = {
  lines: [{ id: 0, text: 'Type "help" for the commands. Tab completes a word.', tone: "" }],
  typed: [],
  tab: "console",
  ids: 0,
};

export function Dev({ start }: { start: Start }) {
  const desk = useDesk();
  const [lines, setLines] = useState(past.lines);
  const [tab, setTab] = useState(past.tab);
  const keep = (all: Line[]) => {
    past.lines = all.slice(-LINES);
    setLines(past.lines);
  };
  const add = (text: string, tone: Line["tone"]) =>
    text && keep([...past.lines, { id: ++past.ids, text, tone }]);
  const host: Host = { desk, start, clear: () => keep([]) };
  const run = async (line: string) => {
    add(line, "said");
    const { text, bad } = await obey(host, line);
    add(text, bad ? "bad" : "");
    desk.touch();
  };
  return (
    <Tabs.Root
      className="dev"
      value={tab}
      onValueChange={(v) => {
        past.tab = v;
        setTab(v);
      }}
      role="dialog"
      aria-label="Dev menu"
    >
      <header>
        <h2>Dev</h2>
        <Tabs.List>
          <Tabs.Trigger value="console">Console</Tabs.Trigger>
          <Tabs.Trigger value="tools">Tools</Tabs.Trigger>
        </Tabs.List>
        <Icon name="Close" keys="`" onClick={() => desk.openDev(false)}>
          <X />
        </Icon>
      </header>
      {desk.duel.on && <p className="dim">The other player is told what you change here.</p>}
      <Tabs.Content value="console">
        <Console host={host} lines={lines} run={run} />
      </Tabs.Content>
      <Tabs.Content value="tools">
        <Tools host={host} run={run} last={lines[lines.length - 1]} />
      </Tabs.Content>
    </Tabs.Root>
  );
}

function Console({ host, lines, run }: { host: Host; lines: Line[]; run: (line: string) => void }) {
  const [text, write] = useState("");
  /** How far back in what was typed, 0 for a new line. */
  const [back, setBack] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const end = useRef<HTMLLIElement>(null);
  useEffect(() => field.current?.focus(), []);
  // In braces: Chrome gives a promise back, which React would take for something to call.
  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [lines]);
  const some = text ? offers(host, text) : [];
  const args = COMMANDS[text.trim().split(" ")[0]]?.args;
  const complete = (word: string) => {
    write(`${text.replace(/\S*$/, "")}${word} `);
    field.current?.focus();
  };
  const recall = (to: number) => {
    const at = Math.min(Math.max(to, 0), past.typed.length);
    setBack(at);
    write(at ? past.typed[past.typed.length - at] : "");
  };
  return (
    <>
      <ol role="log">
        {lines.map((l) => (
          <li key={l.id} className={l.tone}>
            {l.text}
          </li>
        ))}
        <li ref={end} aria-hidden="true" />
      </ol>
      <div className="offers">
        {some.slice(0, OFFERS).map((o) => (
          <button key={o} onClick={() => complete(o)}>
            {o}
          </button>
        ))}
        {some.length > OFFERS && <span className="dim">{some.length - OFFERS} more</span>}
        {!some.length && args && <span className="dim">{args}</span>}
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const line = text.trim();
          write("");
          setBack(0);
          if (!line) return;
          if (past.typed[past.typed.length - 1] !== line) past.typed.push(line);
          run(line);
        }}
      >
        <input
          ref={field}
          value={text}
          aria-label="Command"
          placeholder="Command"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          onChange={(e) => write(e.target.value)}
          onKeyDown={(e) => {
            const close = e.code === "Backquote" || e.key === "Escape";
            if (e.key === "Tab" && some.length && !e.shiftKey) complete(some[0]);
            else if (e.key === "ArrowUp") recall(back + 1);
            else if (e.key === "ArrowDown") recall(back - 1);
            else if (close) host.desk.openDev(false);
            else return;
            e.preventDefault();
            e.stopPropagation();
          }}
        />
      </form>
    </>
  );
}

function Tools({ host, run, last }: { host: Host; run: (line: string) => void; last?: Line }) {
  const { desk } = host;
  const { session } = desk;
  const { sides } = session.theatre;
  const own = session.watching ? 0 : session.side;
  // Only what its own buttons gave, not what was typed before.
  const [from] = useState(past.ids);
  /** A button for a command. It says why when it cannot be used. */
  const act = (name: string, line: string, needs?: false | string) => {
    const word = line.split(" ")[0];
    const why = barred(host, word) ?? (needs || null);
    return (
      <Tip text={why ?? COMMANDS[word].about}>
        <button className="big" aria-disabled={!!why} onClick={() => !why && run(line)}>
          {name}
        </button>
      </Tip>
    );
  };
  const none = !desk.units.length && "Pick a unit on the map first.";
  const town = desk.look?.what === "town" ? session.catalog.towns[desk.look.id] : null;
  const war = !session.demo;
  return (
    <>
      <Group name="Time">
        {war && !session.strict && (
          <Choice
            name="Speed"
            options={(session.link ? SPEEDS : FAST).map((n) => ({ name: `${n}×` }))}
            value={(session.link ? SPEEDS : FAST).indexOf(session.speed)}
            onPick={(i) => run(`speed ${(session.link ? SPEEDS : FAST)[i]}`)}
          />
        )}
        <div className="row">
          {act(session.paused ? "Run" : "Pause", "pause")}
          {act("One tick", "step")}
          {act("One stage", "skip 1")}
          {act("Five stages", "skip 5")}
        </div>
      </Group>
      <Group name={desk.units.length ? `Picked units: ${desk.units.length}` : "Picked units"}>
        <div className="row">
          {act("Make fresh", "refit", none)}
          {act(desk.dropping ? "Click the map" : "Put down", "drop", none)}
          {act("Destroy", "kill", none)}
        </div>
      </Group>
      <Group name="Your side">
        <div className="row">
          {act("All fresh", "refit all")}
          {act(desk.dump === null ? "Fill all dumps" : "Fill this dump", "stock")}
        </div>
        {war && (
          <>
            <Switch
              name="See everything"
              tip={COMMANDS.reveal.about}
              on={session.cheats.bare[own]}
              onChange={(on) => run(`reveal ${on ? "on" : "off"}`)}
            />
            {[0, 1].map((side) => (
              <Switch
                key={side}
                name={`Computer leads ${sides[side]}`}
                tip={COMMANDS.computer.about}
                on={session.cheats.led[side]}
                onChange={(on) => run(`computer ${side} ${on ? "on" : "off"}`)}
              />
            ))}
          </>
        )}
      </Group>
      {war && (
        <Group name="Weather">
          <Choice
            name="Weather"
            options={SKIES.map((name) => ({ name }))}
            value={session.hud.sky}
            onPick={(i) => run(`weather ${SKIES[i].replace(/\s+/g, "")}`)}
          />
        </Group>
      )}
      <Group name={town ? town.name : "Town"}>
        <div className="row">
          {[0, 1].map((side) => (
            <span key={side}>
              {act(
                `To ${sides[side]}`,
                `town ${town?.key} ${side}`,
                !town && "Click a town on the map first.",
              )}
            </span>
          ))}
        </div>
      </Group>
      <Group name="End the war">
        <div className="row">
          {[0, 1].map((side) => (
            <span key={side}>{act(`${sides[side]} wins`, `end ${side}`)}</span>
          ))}
        </div>
      </Group>
      <Group name="Show">
        <Switch name="Frame rate" on={desk.settings.meter} onChange={(meter) => desk.choose({ meter })} />
        <Switch name="Only the land" keys="F9" on={desk.bare} onChange={(bare) => desk.set({ bare })} />
        {!desk.duel.on && (
          <Switch
            name="Plans of the enemy's general"
            on={desk.spy && desk.plans}
            onChange={(on) => desk.set({ spy: on, plans: on })}
          />
        )}
        <div className="row">
          {act("Numbers", "info")}
          {act("Copy this war", "copy")}
        </div>
      </Group>
      {last && last.id > from && last.tone !== "said" && <output className={last.tone}>{last.text}</output>}
    </>
  );
}
const FAST = [1, 4, 16, 64];

function Group({ name, children }: { name: string; children: ReactNode }) {
  return (
    <section>
      <h3>{name}</h3>
      {children}
    </section>
  );
}
