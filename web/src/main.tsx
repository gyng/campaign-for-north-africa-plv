import { createRoot } from "react-dom/client";
import { offerTools } from "./agent/webmcp.ts";
import { Barks, type Spoken } from "./audio/barks.ts";
import { type Heard, Sound } from "./audio/sound.ts";
import { Traffic } from "./audio/traffic.ts";
import { dress } from "./data/look.ts";
import { news } from "./data/words.ts";
import { Director } from "./input/director.ts";
import { Controls } from "./input/controls.ts";
import { limiter } from "./render/quality.ts";
import { staffs } from "./render/signs.ts";
import { World } from "./render/world.ts";
import { Core } from "./sim/core.ts";
import { clearSave, writeLog, writeSave } from "./sim/save.ts";
import { type GameEvent, Session } from "./sim/session.ts";
import { arrive, travel, whereTo } from "./sim/travel.ts";
import { burn } from "./ui/fire.ts";
import { App } from "./ui/App.tsx";
import { pictureOf } from "./ui/Flag.tsx";
import type { Start } from "./ui/NewWar.tsx";
import { loaded, loading, stuck } from "./ui/loading.ts";
import { openDesk } from "./ui/desk.ts";
import { campaignIn, readLink, withoutLink } from "./ui/link.ts";
import { resume } from "./ui/resume.ts";
import "./ui/ui.css";

const find = (id: string) => document.getElementById(id) as HTMLElement;
const crash = (e: unknown) => {
  document.querySelector(".crash")?.remove();
  const el = Object.assign(document.createElement("div"), { className: "crash", textContent: String(e) });
  document.body.append(el);
};

/** Does one step of the start. If it fails there is no game, so the page says why. */
async function first<T>(share: number, what: string, make: () => T, why: string): Promise<Awaited<T>> {
  await loading(share, what);
  try {
    return await make();
  } catch (e) {
    stuck(why, e);
    throw e;
  }
}
const trip = arrive();
const core = await first(
  0.2,
  "Briefing the staff",
  () => Core.load(whereTo(trip, campaignIn(location.search))),
  "The game did not load. Check your connection and load the page again.",
);
const place = core.catalog.theatres[core.catalog.theatre];
dress(place.look, place.key);
staffs(core.catalog.scenarios.find((s) => s.theatre === core.catalog.theatre)?.from ?? "");
place.flags.forEach(pictureOf);
const session = new Session(core);
/** The war behind the menu is the first one on this map. */
const backdrop = core.catalog.scenarios.findIndex((s) => s.theatre === core.catalog.theatre);
const desk = openDesk(session);
desk.offer = readLink(location.search, core.catalog);
if (desk.offer)
  history.replaceState(null, "", location.pathname + withoutLink(location.search) + location.hash);
const demo = () => {
  desk.duel.leave();
  session.begin((Math.random() * 1e9) | 0, 0, { demo: true, scenario: backdrop });
  desk.clear();
  desk.set({ menu: true });
};
await loading(0.4, "Moving up the front line");
session.begin(7, 0, { demo: true, scenario: backdrop });
const world = await first(
  0.6,
  "Raising the escarpments",
  () => new World(find("map") as HTMLCanvasElement, find("labels"), desk),
  "The map needs WebGL, and this browser has it turned off or does not have it.",
);
await loading(0.9, "Boiling the water");
const controls = new Controls(find("map"), find("labels"), desk, world);
const director = new Director(desk, world.camera);
director.dogfight = () => world.flights.dogfight;
director.level = world.camera.level = (x, z) => world.ground.height(x, z);
desk.goTo = (x, z, far) => {
  desk.direct(false);
  world.camera.goTo(x, z, far);
};
desk.duel.onQuit = demo;
desk.photograph = world.photograph;
desk.chart = world.ground;
desk.cost = () => {
  const { render, memory, programs } = world.renderer.info;
  return {
    calls: render.calls,
    triangles: render.triangles,
    programs: programs?.length ?? 0,
    textures: memory.textures,
  };
};
desk.lamp = () => world.day.sun;
desk.hold = (hand) => world.camera.hold(hand);
desk.middle = () => world.camera.target;
/** What the press takes pictures of, and how long it waits between two, in milliseconds. */
const PRESS = new Set(["town", "destroyed", "surrendered", "fleet", "raid", "round"]);
const REST = 9000;
let pressed = 0;
const press = (e: GameEvent) => {
  const now = performance.now();
  const quiet = session.demo || session.loading || desk.menu || desk.reel || document.hidden;
  if (quiet || !PRESS.has(e.type) || now - pressed < REST || !(session.watching || session.sight[e.hex]))
    return;
  pressed = now;
  // Shells take a moment to land.
  const { wars } = desk;
  setTimeout(() => {
    if (wars === desk.wars) void desk.cover({ x: e.x, z: e.z });
  }, 700);
};
desk.pip = (name, frame, aim) => world.pip.show(name, frame, aim);
desk.frame = () =>
  [
    [0, 0],
    [innerWidth, 0],
    [innerWidth, innerHeight],
    [0, innerHeight],
  ].flatMap(([x, y]) => {
    const p = world.camera.ground(x, y);
    return p ? [[p.x, p.z] as [number, number]] : [];
  });
const sound = new Sound();
desk.sound = (name) => sound.play(name);
for (const first of ["pointerdown", "keydown"]) addEventListener(first, () => sound.wake());
/** How near the middle of the view something is, 1 to 0. */
const nearness = (x: number, z: number) => {
  const { target, distance } = world.camera;
  return Math.max(0, 1 - Math.hypot(x - target.x, z - target.z) / (distance * 0.9 + 8));
};

const barks = new Barks(session, sound);
desk.voice = (unit, situation) => void barks.say(unit, situation);
const traffic = new Traffic(session, sound, barks);
/** How a station comes in: clear in the middle of the view, poor far outside it. */
const air = (x: number, z: number) => {
  const { target, distance } = world.camera;
  const reach = distance * 0.6;
  const pan = Math.max(-1, Math.min(1, (x - target.x) / reach));
  return { pan: pan * 0.8, clear: 1 / (1 + (Math.hypot(x - target.x, z - target.z) / reach) ** 2 / 2) };
};
barks.onLine = traffic.onLine = (line: Spoken) => {
  desk.line = line;
  // Long enough to read it, and at least as long as it is heard.
  setTimeout(
    () => {
      if (desk.line === line) desk.line = null;
      desk.touch();
    },
    1800 + (line.english ?? line.text).length * 55,
  );
  desk.touch();
};

/** Everything that a new war clears away. */
const enter = () => {
  desk.offer = null;
  desk.clear();
  desk.set({ menu: false });
  desk.direct(session.watching);
  const [lead] = session.mine;
  if (session.watching || !lead) {
    const all = [...session.units.values()];
    const middle = (k: "x" | "z") => all.reduce((sum, u) => sum + u[k], 0) / Math.max(all.length, 1);
    world.camera.goTo(middle("x"), middle("z"), Math.min(78, session.catalog.cols * 0.6));
  } else world.camera.goTo(lead.x + 4, lead.z - 2, 30);
};
const start: Start = (war) => {
  desk.duel.leave();
  const { side, strict, scenario, ruleset, help, skill, temper } = war;
  if (!session.core.here(scenario)) return travel({ scenario, start: war });
  // A lesson does not touch the campaign that is saved.
  part();
  session.begin(war.seed ?? (Math.random() * 1e9) | 0, side, { strict, scenario, ruleset, help });
  if (!session.lesson) session.appoint(skill ?? desk.settings.skill, temper ?? desk.settings.temper);
  enter();
};
desk.duel.onStart = (setup, seed, side) => {
  // The room lets this page in again when it is back.
  if (!session.core.here(setup.scenario)) {
    travel({ scenario: setup.scenario });
    return false;
  }
  part();
  session.meet(setup, seed, side);
  enter();
  desk.sound("good");
  return true;
};
desk.duel.onSaid = () => desk.sound("page");
if (desk.duel.before) desk.duel.join(desk.duel.before);
const offer = offerTools(
  { session, start: (scenario, side) => start({ scenario, side, strict: false }) },
  () => !session.link,
);
offer();
session.watch(offer);
createRoot(find("ui")).render(<App start={start} demo={demo} />);

/** Left and right of the view, -1 to 1. */
const panned = (x: number, z: number) => {
  const [px] = world.camera.screen(x, 0, z);
  return Math.max(-1, Math.min(1, (px / innerWidth) * 2 - 1));
};
world.convoys.fleet.heard = (what, x, z, big) => {
  if (!desk.menu) sound.bang(what, nearness(x, z), panned(x, z), big);
};
const aloft: Heard = (what, x, z, model) => {
  if (!desk.menu) sound.aloft(what, nearness(x, z), panned(x, z), model);
};
world.flights.heard = world.army.combat.raid.heard = aloft;

session.onEvent = (e) => {
  if (!session.demo) desk.log.hear(session, e);
  if (e.type === "retreat") session.flee(e.a, e);
  if (e.type === "surrendered" || e.type === "destroyed") session.lose(e.a, e.type, e);
  if (session.watching && !session.demo) desk.story.hear(session, e);
  director.hear(e);
  if (e.type === "over" && !session.demo && !session.shared && !session.lesson) clearSave();
  if (desk.menu) return;
  world.show(e);
  press(e);
  if (e.type === "town") {
    const { name, size } = session.catalog.towns[e.a];
    const won = e.b === session.side;
    desk.ping(e.x, e.z, { town: true, foe: session.watching ? e.b === 1 : !won });
    if (size > 1)
      desk.shout(
        session.watching ? `${name} falls` : won ? `${name} taken` : `${name} lost`,
        session.watching ? "plain" : won ? "good" : "bad",
      );
  }
  const n = news(session, e);
  if (n) {
    desk.tell(n);
    if (n.tone !== "plain" && e.type !== "over") desk.sound(n.tone);
    if (n.tone === "bad" && desk.settings.wary && !session.link) session.setPaused(true);
  }
  if (e.type === "town" && e.b === session.side) desk.seen.add("town");
  if (e.type === "over") {
    const won = session.watching || session.hud.over > 0 === (session.side === 0);
    desk.sound(won ? "won" : "lost");
  }
  sound.happen(e, nearness(e.x, e.z), panned(e.x, e.z));
  // One report of each thing is enough.
  if (!traffic.happen(e)) barks.happen(e);
};

/** The war waits while the player is somewhere else, and goes on when they are back. */
let waiting = false;
const away = () => {
  if (!desk.settings.away || session.link || session.demo || session.over || session.paused) return;
  session.setPaused(true);
  waiting = session.paused;
};
const back = () => {
  if (waiting && session.paused && !desk.menu) session.setPaused(false);
  waiting = false;
};
addEventListener("blur", away);
addEventListener("focus", back);
document.addEventListener("visibilitychange", () => (document.hidden ? away() : back()));

let saved = -1;
/** Everything that a moment of the page's time does. */
function pass(dt: number) {
  // Nobody sees the map while a save is played again, and that goes faster without it.
  if (session.loading) return;
  session.advance(dt);
  // The war behind the menu never ends.
  if (session.demo && session.over) demo();
  world.camera.ease = director.active ? director.ease : 11;
  controls.update(dt);
  if (session.watching && !session.demo && !desk.menu) desk.story.update(session, dt);
  director.update(dt);
  world.frame(dt);
  burn(session.paused ? 0 : dt);
  sound.night = world.night;
  sound.noises = world.noises;
  sound.volume = desk.settings.volume;
  sound.update(session, world.camera, nearness, world.sea(), desk.muted, desk.menu, dt);
  barks.volume = traffic.volume = desk.settings.voices ? 1 : 0;
  barks.update(nearness, desk.muted, desk.menu, dt);
  traffic.update(air, desk.muted, desk.menu, dt);
  const tick = Math.floor(session.hud.tick / 100);
  if (tick === saved || !own()) return;
  saved = tick;
  store();
}
/** Whether the war is one that is saved. */
const own = () => !session.demo && !session.over && !session.shared && !session.lesson && !session.loading;
// Orders given while the war stands still would be lost with the page.
// A page where nothing has changed keeps quiet, because the player may have gone on in another.
const part = () => own() && mark() !== kept && store();
addEventListener("pagehide", part);
document.addEventListener("visibilitychange", () => document.hidden && part());
const mark = () => `${session.save.seed} ${session.hud.tick} ${session.log.length}`;
let kept = "";
function store() {
  kept = mark();
  writeSave(session.save);
  writeLog(desk.log.keep(session));
}
// A graphics driver that starts again loses the land, which is painted only once. The page paints it when it loads.
find("map").addEventListener("webglcontextrestored", () => {
  if (!own()) return location.reload();
  store();
  travel({ scenario: session.scenario, resume: true });
});
let last = performance.now();
const wanted = limiter();
function frame(now: number) {
  if (!wanted(now, desk.settings.rate)) return void requestAnimationFrame(frame);
  // The first frame can be stamped earlier than `last`.
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
  last = now;
  pass(dt);
  // Last, so that a fault stops the war as well as the picture.
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
if (trip?.start) start(trip.start);
else if (trip?.resume) await resume(desk);
loaded();

Object.assign(window, {
  cna: { build: __BUILD__, session, world, desk, director, start, sound, barks, traffic, pass },
});

if (import.meta.hot) {
  import.meta.hot.on("core", async () => {
    try {
      session.swap(await Core.load({ scenario: session.scenario }));
      document.querySelector(".crash")?.remove();
    } catch (e) {
      crash(e);
    }
  });
}
