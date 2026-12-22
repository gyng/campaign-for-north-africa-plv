import { createRoot } from "react-dom/client";
import { offerTools } from "./agent/webmcp.ts";
import { Barks, type Spoken } from "./audio/barks.ts";
import { Sound } from "./audio/sound.ts";
import { Traffic } from "./audio/traffic.ts";
import { news } from "./data/words.ts";
import { Controls } from "./input/controls.ts";
import { World } from "./render/world.ts";
import { Core } from "./sim/core.ts";
import { clearSave, writeLog, writeSave } from "./sim/save.ts";
import { Session } from "./sim/session.ts";
import { App } from "./ui/App.tsx";
import type { Start } from "./ui/NewWar.tsx";
import { openDesk } from "./ui/desk.ts";
import "./ui/ui.css";

const find = (id: string) => document.getElementById(id) as HTMLElement;
const crash = (e: unknown) => {
  document.querySelector(".crash")?.remove();
  const el = Object.assign(document.createElement("div"), { className: "crash", textContent: String(e) });
  document.body.append(el);
};

const session = new Session(await Core.load());
const desk = openDesk(session);
const demo = () => {
  desk.duel.leave();
  session.begin((Math.random() * 1e9) | 0, 0, { demo: true });
  desk.clear();
  desk.set({ menu: true });
};
session.begin(7, 0, { demo: true });
const world = new World(find("map") as HTMLCanvasElement, find("labels"), desk);
const controls = new Controls(find("map"), find("labels"), desk, world);
/** Behind the menu, the camera drifts over the table, now close to the front and now far above it. */
let turn = 0;
const wander = () => {
  const list = [...session.units.values()].filter((u) => u.side === 0).sort((a, b) => b.x - a.x);
  const at = session.battles[0] ?? list[1] ?? list[0];
  const far = [24, 60, 17, 88][turn++ % 4];
  // The words are on the left, so what matters goes to the right.
  if (at) world.camera.goTo(at.x - far * 0.2, at.z - 1, far);
};
wander();
world.camera.jump();
setInterval(() => desk.menu && session.demo && wander(), 11000);
desk.goTo = (x, z, far) => world.camera.goTo(x, z, far);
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
  world.army.reset();
  desk.clear();
  desk.set({ menu: false });
  const [lead] = session.mine;
  if (session.watching || !lead) world.camera.goTo(60, 26, 78);
  else world.camera.goTo(lead.x + 4, lead.z - 2, 30);
};
const start: Start = ({ side, strict, scenario }) => {
  desk.duel.leave();
  session.begin((Math.random() * 1e9) | 0, side, { strict, scenario });
  enter();
};
desk.duel.onStart = ({ strict, scenario }, seed, side) => {
  session.begin(seed, side, { strict, scenario });
  for (const s of [0, 1]) session.core.computer(s, false);
  // Whoever is ready first can start the clock.
  session.paused = !strict;
  enter();
  desk.sound("good");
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

session.onEvent = (e) => {
  if (!session.demo) desk.log.hear(session, e);
  if (e.type === "retreat") session.flee(e.a, e);
  if (e.type === "surrendered" || e.type === "destroyed") session.lose(e.a, e.type, e);
  if (desk.menu) return;
  const n = news(session, e);
  if (n) {
    desk.tell(n);
    if (n.tone !== "plain") desk.sound(n.tone);
    if (n.tone === "bad" && desk.settings.wary && !session.link) session.setPaused(true);
  }
  if (e.type === "town" && e.b === session.side) desk.seen.add("town");
  if (e.type === "over" && !session.link) clearSave();
  const [px] = world.camera.screen(e.x, 0, e.z);
  const pan = Math.max(-1, Math.min(1, (px / innerWidth) * 2 - 1));
  sound.happen(e, nearness(e.x, e.z), pan);
  // One report of each thing is enough.
  if (!traffic.happen(e)) barks.happen(e);
};

let saved = -1;
let last = performance.now();
function frame(now: number) {
  // The first frame can be stamped earlier than `last`.
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.1);
  last = now;
  session.advance(dt);
  world.camera.ease = desk.menu && session.demo ? 0.35 : 11;
  controls.update(dt);
  world.frame(dt);
  sound.volume = desk.settings.volume;
  sound.update(session, world.camera, nearness, world.sea(), desk.muted, desk.menu, dt);
  barks.volume = traffic.volume = desk.settings.voices ? 1 : 0;
  barks.update(nearness, desk.muted, desk.menu, dt);
  traffic.update(air, desk.muted, desk.menu, dt);
  const tick = Math.floor(session.hud.tick / 100);
  if (tick !== saved && !session.demo && !session.over && !session.link && !session.lesson) {
    saved = tick;
    writeSave(session.save);
    writeLog(desk.log.keep(session));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

Object.assign(window, { cna: { build: __BUILD__, session, world, desk, start, sound, barks, traffic } });

if (import.meta.hot) {
  import.meta.hot.on("core", async () => {
    try {
      session.swap(await Core.load());
      document.querySelector(".crash")?.remove();
    } catch (e) {
      crash(e);
    }
  });
}
