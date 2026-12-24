import { TOUCH } from "../data/touch.ts";
import { useDesk } from "./desk.ts";
import { SignKey } from "./SignKey.tsx";

type List = Record<string, [key: string, what: string][]>;
/** The same with fingers. */
const FINGERS: List = {
  Pick: [
    ["Tap", "Pick one. Again lets go of it"],
    ["Hold on a unit", "Add it to them, or take it out"],
    ["Hold, then drag", "Pick several in a box"],
  ],
  Orders: [
    ["Tap the map", "Go there"],
    ["Tap an enemy", "Attack"],
    ["Hold on the map", "Then go there"],
  ],
  Map: [
    ["Drag", "Move the map"],
    ["Two fingers", "Zoom"],
  ],
};

const KEYS: List = {
  Pick: [
    ["Click, drag", "Pick one or several"],
    ["Shift + click or drag", "Add to them"],
    ["Double-click", "All of that kind in view"],
    ["1 to 9", "A group. Twice goes there"],
    ["Ctrl + 1 to 9", "Keep a group"],
    ["Shift + 1 to 9", "Add to a group"],
    ["Shift + F2", "Everyone in view"],
    ["Ctrl + A, F2", "Everyone"],
    ["Tab, F1", "Next unit that needs orders"],
  ],
  Orders: [
    ["Right-click", "Go there, or attack"],
    ["Shift + right-click", "Then go there"],
    ["X, then click", "Push and attack there"],
    ["H", "Halt"],
    ["R", "March or push"],
    ["Q, Y, U", "Hold, delay or fall back"],
    ["T", "Delegate what is open to its staff"],
    ["Shift + T", "The second switch of a panel"],
    ["K, J", "Send off a battlegroup, or rejoin"],
    ["O", "Open a dump"],
    ["L", "Send your leader here"],
  ],
  Map: [
    ["Right-drag, W A S D", "Move the map"],
    ["Wheel", "Zoom"],
    ["C", "Look at the unit"],
    ["G, F3", "Go to the news, or the next fight"],
    ["Z", "Draw on it: battle plan, who holds what, terrain, going, supply"],
    ["P", "The land, the printed map over it, or paper alone"],
    ["F8", "Camera. Enter takes the picture"],
    ["F9", "Only the land: hides units, names and panels"],
    ["0", "The camera follows the action by itself"],
    ["F, V, B, .", "Supply, ships, aircraft, your general"],
    ["B, . when you watch", "Low camera angles, the story"],
    ["` below Esc", "Dev menu and console"],
    ["E, N, I", "Log, numbers, under the hood"],
    ["F4, F7", "Calendar, newspaper"],
    [",", "Places"],
    ["Space, + and \u2212", "Pause and speed"],
    ["Enter", "Talk, with two players"],
  ],
};

export function Keys() {
  const { leader } = useDesk().session.theatre;
  return (
    <>
      {Object.entries(TOUCH ? FINGERS : KEYS).map(([name, list]) => (
        <section key={name}>
          <h3>{name}</h3>
          <dl className="keys">
            {list.map(([key, what]) =>
              key === "L" && !leader ? null : (
                <div key={key}>
                  <dt>{key}</dt>
                  <dd>{key === "L" ? `Send ${leader} here` : what}</dd>
                </div>
              ),
            )}
          </dl>
        </section>
      ))}
      <SignKey />
      {!TOUCH && (
        <p className="dim">Classic RTS keys, in the settings, put attack, halt and hold on A, S and D.</p>
      )}
    </>
  );
}
export function KeysPanel() {
  return (
    <section className="card">
      <h2>Keys</h2>
      <Keys />
    </section>
  );
}
