// Under the hood: every number behind the war that this side can know, and the rules that use them.
import { X } from "lucide-react";
import { Tabs } from "radix-ui";
import { useRef } from "react";
import { moment } from "../../data/words.ts";
import { useDesk } from "../desk.ts";
import { useDialog } from "../dialog.ts";
import { Icon } from "../kit.tsx";
import { LogList } from "../LogPanel.tsx";
import { Stats } from "../StatsPanel.tsx";
import { Air } from "./Air.tsx";
import { Fights } from "./Fights.tsx";
import { Generals } from "./Generals.tsx";
import { Rules } from "./Rules.tsx";
import { Supply } from "./Supply.tsx";
import { Units } from "./Units.tsx";

const PAGES = {
  Fights,
  Units,
  Supply,
  "Air and sea": Air,
  Generals,
  Rules,
  Graphs: Stats,
  Log: LogList,
};

export function Hood() {
  const desk = useDesk();
  // The war behind the menu is only a show, so there the rules come first.
  const first = desk.session.demo ? "Rules" : desk.session.battles.length ? "Fights" : "Units";
  const page = useRef<HTMLDivElement>(null);
  useDialog(page);
  return (
    <Tabs.Root
      ref={page}
      className="hood"
      defaultValue={first}
      role="dialog"
      aria-modal
      aria-label="Under the hood"
    >
      <header>
        <h2>Under the hood</h2>
        <Tabs.List>
          {Object.keys(PAGES).map((name) => (
            <Tabs.Trigger key={name} value={name}>
              {name}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {!desk.session.demo && <time>{moment(desk.session)}</time>}
        <Icon name="Close" keys="Esc" onClick={() => desk.set({ hood: false })}>
          <X />
        </Icon>
      </header>
      {Object.entries(PAGES).map(([name, Page]) => (
        <Tabs.Content key={name} value={name}>
          <Page />
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
