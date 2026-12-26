// What the hints say to somebody without a mouse or keys.

/** A telephone or a tablet: fingers, and nothing that hovers. */
export const TOUCH = globalThis.matchMedia?.("(hover: none) and (pointer: coarse)").matches ?? false;

/** Hints that need other words. The rest only change what the hand does. */
const SAID: Record<string, string> = {
  "Drag a box around them, or double-click one for all of its kind.":
    "Hold a finger on each to add it, or hold it on the map and drag a box around them.",
  "Drag a box around your units. Two that attack together do far more than one after the other.":
    "Hold a finger on the map, then drag a box around your units. Two that attack together do far more than one after the other.",
  "Press F. Arcs are truck routes. A red ring is a unit no dump can reach.":
    "Tap the truck at the top. Arcs are truck routes. A red ring is a unit no dump can reach.",
  "Press F. Each arc is a truck route from a dump. Units far from a dump run dry and stop. Press F again to close it.":
    "Tap the truck at the top. Each arc is a truck route from a dump. Units far from a dump run dry and stop. Tap it again to close it.",
  "Press V. The staff choose the cargo until you do.":
    "Tap the ship at the top. The staff choose the cargo until you do.",
  "Press B. Hover over a job to see what it does.": "Tap the aeroplane at the top.",
  "Press B and Pick a target, then click the map.":
    "Tap the aeroplane at the top, Pick a target, then the map.",
  "Pick one and press T. Its commander gives the orders until you do.":
    "Pick one and turn on Delegate. Its commander gives the orders until you do.",
  "Pick a unit and press T. Its commander now gives the orders, until you do.":
    "Pick a unit and turn on Delegate. Its commander now gives the orders, until you do.",
  "Shift and right-click adds a place to go after the first.":
    "Hold a finger on the map. That adds a place to go after the first.",
  "Pick several and press Ctrl and a number. That number picks them again.": "This one needs a keyboard.",
  "Pick it and press J. It rejoins its division.": "Pick it and tap Rejoin. It goes back to its division.",
  "Hold the right mouse button and drag the map, or use W A S D.": "Drag the map with one finger.",
  "Turn the wheel. The counters turn into the men and tanks they stand for.":
    "Pull two fingers apart. The counters turn into the men and tanks they stand for.",
  "Click a counter, or one of the cards at the bottom. Its panel opens on the right.":
    "Tap a counter, or one of the cards at the bottom. Its panel opens.",
  "Press Space, and again to go on. You can give orders while it stands still.":
    "Tap the two bars at the top, and again to go on. You can give orders while it stands still.",
  "Press Space to go on, and the 1× at the top to go faster.":
    "Tap the sign at the top to go on, and the 1× beside it to go faster.",
};

/** A hint in the words for this machine. */
export function hint(text: string, touch = TOUCH): string {
  if (!touch) return text;
  return (
    SAID[text] ??
    text
      .replace(/\b(Right-click|Click)\b/g, "Tap")
      .replace(/\b(right-click|click)\b/g, "tap")
      .replace(/\bpress T and\b/g, "turn on Delegate and")
  );
}
/** Every hint with words of its own, so that a test can see that each still exists. */
export const OTHER_WORDS = Object.keys(SAID);
