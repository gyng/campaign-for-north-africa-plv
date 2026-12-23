// Short films of the game with its sound, for review: `node tools/frozen.mjs 4297 tools/film.mjs [name…]`.
// They go to .shots/. Each scene is what to do on the page, and the seconds to wait after it.
import { mkdirSync, writeFileSync } from "node:fs";
import { open } from "./browser.mjs";

const FLAGS = ["--auto-accept-this-tab-capture", "--autoplay-policy=no-user-gesture-required"];
mkdirSync(".shots", { recursive: true });
const only = process.argv.slice(2);
const { browser, page, errors } = await open({ args: FLAGS });

/** Starts a war and lets the computer lead it for some stages, so that there is something to see. */
const war = (side, stages) =>
  page.evaluate(
    ([side, stages]) => {
      window.cna.start({ side, strict: false, scenario: 0 });
      const { session } = window.cna;
      if (side < 2) session.core.computer(side, true);
      session.setPaused(false);
      const ticks = stages * session.catalog.stageSecs * session.catalog.tickHz;
      for (let i = 0; i < ticks / 20; i++) {
        session.debt = 20;
        session.advance(0.0001);
      }
      if (side < 2) session.core.computer(side, false);
    },
    [side, stages],
  );
const at = (find, far) =>
  `(() => { const { session: s, world: w } = cna; const p = ${find}; w.camera.goTo(p.x, p.z, ${far}); })()`;
const town = (key) => `s.towns[s.catalog.towns.findIndex((t) => t.key === "${key}")]`;
const jump = "cna.world.camera.jump()";

const SCENES = {
  orders: {
    before: () => war(0, 0),
    steps: [
      [`cna.desk.pick(cna.session.mine[0].id)`, 3],
      [
        `cna.desk.move(cna.session.towns[cna.session.catalog.towns.findIndex((t) => t.key === "agedabia")].hex)`,
        5,
      ],
      [at("s.mine[0]", 12), 5],
      [`cna.desk.pickAll(cna.session.mine.map((u) => u.id))`, 3],
      [`cna.desk.helper.set(true)`, 4],
    ],
  },
  battle: {
    before: async () => {
      await war(2, 9);
      // On to a fight that will last: the attackers have been at it, and are not winning.
      await page.evaluate(async () => {
        const { session } = window.cna;
        const good = (b) => b.edge < 2 && b.rounds >= 2 && session.attackers(b).length > 0;
        for (let i = 0; i < 9000 && !session.battles.some(good); i++) {
          session.debt = 5;
          session.advance(0.0001);
        }
        window.fight = session.battles.find(good) ?? session.battles[0] ?? session.mine[0];
      });
      await page.evaluate(`${at("window.fight", 26)}; ${jump}`);
    },
    steps: [
      ["0", 4],
      [at("window.fight", 9), 10],
      [`cna.desk.inspect("fight", window.fight.hex)`, 6],
    ],
  },
  // The first fight in the air: the aircraft fly ahead of the clock until two flights meet.
  dogfight: {
    before: async () => {
      await war(2, 6);
      await page.evaluate(() => {
        const { session, world } = window.cna;
        const { flights, fx } = world;
        for (let i = 0; i < 60000 && !flights.dogfight; i++) {
          // In a storm they stay down, so the war goes on until it is over.
          if (session.hud.sky > 1) {
            session.debt = 20;
            session.advance(0.0001);
          }
          flights.update(1 / 30, 10);
          fx.trails.used = 0;
        }
        window.cna.desk.direct(false);
        const { x, z } = flights.dogfight;
        window.cna.world.camera.goTo(x, z - 1.3, 9);
        window.cna.world.camera.jump();
      });
    },
    steps: [["0", 26]],
  },
  map: {
    before: async () => {
      await war(2, 4);
      await page.evaluate(`${at(town("benghazi"), 15)}; ${jump}`);
    },
    steps: [
      ["0", 5],
      [at("{ x: 60, z: 24 }", 85), 5],
      [at(town("tobruk"), 17), 6],
    ],
  },
};

await page.mouse.click(1200, 700);
for (const [name, { before, steps }] of Object.entries(SCENES)) {
  if (only.length && !only.includes(name)) continue;
  await before();
  await page.waitForTimeout(1200);
  await page.evaluate(async () => {
    if (!window.tape) {
      const video = { frameRate: 60, width: innerWidth, height: innerHeight };
      const tab = await navigator.mediaDevices.getDisplayMedia({
        video,
        audio: false,
        preferCurrentTab: true,
      });
      // Sound comes from the game's own mixer. The tab is mute, so nothing plays aloud meanwhile.
      const { ctx, out } = window.cna.sound;
      const ear = ctx.createMediaStreamDestination();
      out.connect(ear);
      window.tape = new MediaStream([...tab.getVideoTracks(), ...ear.stream.getAudioTracks()]);
    }
    const type = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/webm;codecs=vp9,opus"].find((t) =>
      MediaRecorder.isTypeSupported(t),
    );
    const film = new MediaRecorder(window.tape, { mimeType: type, videoBitsPerSecond: 9e6 });
    const parts = [];
    film.ondataavailable = (e) => parts.push(e.data);
    window.film = { film, parts };
    film.start();
  });
  for (const [act, seconds] of steps) {
    await page.evaluate(act);
    await page.waitForTimeout(seconds * 1000);
  }
  const { type, data, sound } = await page.evaluate(async () => {
    const { film, parts } = window.film;
    await new Promise((done) => {
      film.onstop = done;
      film.stop();
    });
    const blob = new Blob(parts, { type: film.mimeType });
    const url = await new Promise((done) => {
      const r = new FileReader();
      r.onload = () => done(r.result);
      r.readAsDataURL(blob);
    });
    return {
      type: blob.type,
      data: url.split("base64,")[1],
      sound: window.tape.getAudioTracks().length,
    };
  });
  const file = `.shots/${name}.${type.includes("mp4") ? "mp4" : "webm"}`;
  const bytes = Buffer.from(data, "base64");
  writeFileSync(file, bytes);
  console.log(`${file} ${(bytes.length / 1e6).toFixed(1)} MB, ${sound ? "with" : "no"} sound`);
}
console.log(errors.length ? [...new Set(errors)].join("\n") : "no errors");
await browser.close();
