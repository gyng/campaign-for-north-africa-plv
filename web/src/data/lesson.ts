// The words of the tutorial. `ui/Lesson.tsx` decides when each step is done.
export const LESSON = {
  look: ["Look around", "Hold the right mouse button and drag the map, or use W A S D."],
  zoom: ["Come closer", "Turn the wheel. The counters turn into the men and tanks they stand for."],
  pick: [
    "Pick a division",
    "Click a counter, or one of the cards at the bottom. Its panel opens on the right.",
  ],
  move: ["Send it somewhere", "Right-click open ground to the east. The arrow shows its way."],
  clock: ["Stop the clock", "Press Space, and again to go on. You can give orders while it stands still."],
  supply: [
    "See what feeds them",
    "Press F. Each arc is a truck route from a dump. Units far from a dump run dry and stop. Press F again to close it.",
  ],
  several: [
    "Pick them all",
    "Drag a box around your units. Two that attack together do far more than one after the other.",
  ],
  attack: [
    "Attack Mersa Brega",
    "With all of them picked, right-click the town on the coast road to the east. The enemy is in it, even if you cannot see him yet.",
  ],
  fight: [
    "See who is winning",
    "The clock has stopped for you. Click the red star over the fight: it lists everything that helps you, and everything that does not.",
  ],
  win: ["Take the town", "Press Space to go on, and the 1× at the top to go faster."],
  delegate: [
    "Let somebody else do it",
    "Pick a unit and press T. Its commander now gives the orders, until you do.",
  ],
} as const;
export type LessonStep = keyof typeof LESSON;
export const DONE = [
  "That is the war",
  "Move, supply, attack together, and hand over what bores you. The road gets longer with every town you take.",
] as const;
