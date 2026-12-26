// The words of the to-do list, and what each side of each campaign is asked to do. `ui/steps.ts` decides when.
import { GOALS, HINTS, STAGES } from "./made/plans.ts";

type Say = readonly [title: string, how: string];
export const CHAINS = {
  first: { title: "First orders", why: "" },
  advance: { title: "Advance", why: "" },
  hold: { title: "Hold", why: "" },
  relief: { title: "Fight back", why: "Fresh units are on their way" },
  supply: { title: "Feed the army", why: "Units far from a dump stop" },
  lead: { title: "Command less", why: "Let others do the small moves" },
  split: { title: "Split a division", why: "A battlegroup can go around" },
  air: { title: "Use the aircraft", why: "Six jobs, and never enough wings" },
} as const;

export const TODO = {
  pick: ["Pick a division", "Click its counter on the map or below."],
  move: ["Send it somewhere", "Right-click the map. The arrow shows the way it takes."],
  several: ["Pick two or more", "Drag a box around them, or double-click one for all of its kind."],
  back: ["Pull back to {}", "Your forward units are too weak to stand. Right-click {}."],

  take: ["Take {}", "Send several units at once. Together they hit harder."],
  gather: ["Bring three units to {}", "Keep them close and let them fill up before you attack."],

  fort: ["Put two units in {}", "In a town they are hard to drive out."],
  stance: ["Tell the garrison to hold", "Pick it and press Hold. It will not fall back."],
  watchful: ["Keep a unit at {}", "It sees who comes."],
  gatherFront: ["Bring two units to {}", "New units come from the rear, so this takes some days."],
  retake: ["Take a town back", "Pick a weak one, with two units against one."],

  supply: ["Look at your supply", "Press F. Arcs are truck routes. A red ring is a unit no dump can reach."],
  dump: ["Look into a dump", "Click one of the boxes on the map."],
  priority: [
    "Put a dump first",
    "Press First on the one nearest the fighting. Trucks go there before others.",
  ],
  ships: ["See what is on the ships", "Press V. The staff choose the cargo until you do."],

  delegate: ["Delegate a unit", "Pick one and press T. Its commander gives the orders until you do."],
  queue: ["Give a second stop", "Shift and right-click adds a place to go after the first."],
  group: ["Keep a group", "Pick several and press Ctrl and a number. That number picks them again."],

  detach: ["Send off part of a division", "Pick a division and open the fork button."],
  around: ["Move the battlegroup", "Send it round behind the enemy, to cut the road."],
  join: ["Bring it home", "Pick it and press J. It rejoins its division."],

  air: ["Look at your aircraft", "Press B. Hover over a job to see what it does."],
  wing: ["Move a wing to Roads", "Take one from another job. It hunts enemy trucks."],
  raid: ["Send bombers for a target", "Press B and Pick a target, then click the map."],

  goal: ["", ""],
} as const satisfies Record<string, Say>;

export const TROUBLE = {
  rest: "Halt it away from the enemy. Below -26 cohesion it breaks.",
  wait: "A dump is in reach. Keep it still while it fills up.",
  dry: "No dump reaches it. Take it back towards",
  retake: ["Take {} back", "You need it on the last day, {}."],
} as const;
/** Said of a town, for `take`. */
export const TOWNS: Partial<Record<string, string>> = HINTS;

/** What one side is asked to do. Towns are keys of the map. */
export type Plan = {
  /** The town that decides the campaign. */
  key: string;
  /** The last of the first orders: a town to take, or one to pull back to. */
  first?: readonly ["take" | "back", town: string];
  /** Towns to take, in order. */
  advance?: { title: string; why: string; towns: readonly string[] };
  hold?: { title: string; why: string; watch?: string };
  /** Said while units stand idle early on. */
  hurry?: string;
  calm: string;
};
export type Phase = Plan & { from: number };
/** By scenario, the Axis first. One that is not here gets no plan. */
export const PLANS: Partial<Record<string, readonly [Plan, Plan]>> = GOALS;
/** Plans that change with the war, by scenario as above: the stage from which each one holds. */
export const PHASES: Partial<Record<string, readonly [Phase[], Phase[]]>> = STAGES;
export const NEXT = "What next?";
export const OTHER = "Other";
