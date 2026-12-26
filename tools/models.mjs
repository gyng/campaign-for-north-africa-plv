// Pictures of the models and of a battle: `node tools/models.mjs`, or with `sheet`, `fight`, `march`, `modes` or `time`.
// They go to .shots/ as models-*.png, fight-*.png and march-*.png.
import { mkdirSync } from "node:fs";
import { open } from "./browser.mjs";

mkdirSync(".shots", { recursive: true });
const only = process.argv.slice(2);
const wants = (what) => !only.length || only.includes(what);
const { browser, page, errors } = await open();
// Somebody may be editing the game at the same time. Without its socket the page does not reload.
const fresh = async () => {
  await page.reload();
  await page.waitForFunction(() => window.cna, null, { timeout: 20000 });
};
await page.routeWebSocket(/./, () => {});
await fresh();
const save = (name) => page.screenshot({ path: `.shots/${name}.png` });

/** Draws every model on a plain table, instead of the map. */
async function sheet() {
  await page.addStyleTag({ content: "#ui, #labels { display: none }" });
  const counts = await page.evaluate(async () => {
    const { world } = window.cna;
    const { FIGHTER_NAMES, MODELS, MOUNTS, turretOf } = await import("/src/render/models.ts");
    const { Crowd } = await import("/src/render/crowd.ts");
    const { PAINT, UNIFORM } = await import("/src/data/look.ts");
    const [Scene, Lens, Group] = [world.scene, world.camera.lens, new Crowd(1, []).group].map(
      (o) => o.constructor,
    );
    const scene = new Scene();
    const sun = world.sun.clone();
    sun.intensity = 3.1;
    sun.color.set("#ffe9c4");
    sun.castShadow = false;
    const fill = world.fill.clone();
    scene.add(sun, fill);
    scene.background = scene.background ?? world.scene.background.clone().set("#d9c08d");
    const crowd = new Crowd(4, FIGHTER_NAMES);
    scene.add(crowd.group);
    const finnish = /^(fokker|blenheimBare|sledge|finn)/;
    const soviet = /^(t28|sb2|winter|t34|kv1|bt7|ba10|gazAa|f22|gun45|i16|il2|soviet)/;
    const british =
      /cmp|marmon|blenheim|vildebeest|b25|carden|medium|siskin|atlas|fordAA|dragoon|carrier|lanchester|a13|a10|crusader|matilda|pounder|allied|hurricane|valentine|stuart|grant|sherman|buffalo|firefly|tommy|para|typhoon|dakota|gun57|jeep|pack75|slouch|howitzer37|lee|vengeance|mules|pershing|dukw|howitzer|corsair|chaffee|easy8|centurion|gmc|mustang|shooting|superfortress|^m41|^m48|m113|m35|skyraider|dragonfly|phantom|stratofortress|arvn|huey|sioux|comet/;
    const japanese =
      /hago|chiha|tankette|type89|type94|type38|mountain75|japanese|ki43|ki21|ki67|a5m|chinu|ki84|spigot/;
    const italian = /m13|lancia|gun47|Italian|ab41|cr42/;
    const chinese = /t26|gaz|i16|chinese|volunteer/;
    const northkorean = /^(korean|t3485|su76|yak9|il10)/;
    const american = /m1917|french75|gun37|libertyTruck|scoutCar|trooper|p12|p40|keystone/;
    const argentine = /^(aml|mod56|recoilless|skyhawk|dagger|pucara|soldado)/;
    const gulf91 =
      /^(abrams|challenger|bradley|warrior|m270|m109|m198|amx10|humvee|hemtt|warthog|strikeEagle|greyFortress|apache|blackHawk|kevlar)/;
    const iraqi = /^(t72|t62|bmp1|ural)/;
    const pact85 = /^(t80|t64|bmp2|bmd1|btr70|akatsiya|grad|hind|hip8|frogfoot)/;
    const american85 = /^(m60|cobra|seaknight|corsair2|hercules|lvtp7|lvt4|flamer|leatherneck)/;
    const afghan = /^(mujahid|dshk)/;
    const british82 =
      /^(harrier|seaking|wessex|chinook|rotor[345]|sling|scorpion|bv202|lightgun|milan|marine)/;
    const northvietnamese = /^(t54|pt76|k63|m46|zil157|mig21|pith|bush)/;
    const names = FIGHTER_NAMES.filter((n) => !/Turret|bomb/.test(n));
    const columns = 8;
    const wide = 8.4;
    const o = new Group();
    const top = new Group();
    names.forEach((name, i) => {
      const nation = afghan.test(name)
        ? "mujahideen"
        : gulf91.test(name) || american85.test(name)
          ? "american"
          : pact85.test(name)
            ? "soviet"
            : iraqi.test(name)
              ? "iraqi"
              : argentine.test(name)
                ? "argentine"
                : british82.test(name)
                  ? "commonwealth"
                  : finnish.test(name)
                    ? "finnish"
                    : northvietnamese.test(name)
                      ? "northvietnamese"
                      : northkorean.test(name)
                        ? "northkorean"
                        : soviet.test(name)
                          ? "soviet"
                          : british.test(name)
                            ? "commonwealth"
                            : japanese.test(name)
                              ? "japanese"
                              : italian.test(name)
                                ? "italian"
                                : chinese.test(name)
                                  ? "chinese"
                                  : american.test(name)
                                    ? "american"
                                    : "german";
      const colour = /Walker|Kneeler|Team|Rider|trooper|dragoon/.test(name) ? UNIFORM[nation] : PAINT[nation];
      const big = /Walker|Kneeler|Team|Rider|trooper|dragoon/.test(name)
        ? 3
        : /superfortress|stratofortress|greyFortress|chinook|apache|blackHawk|hind|hip8|cobra|rotor|seaking|wessex|huey|sioux|seaknight|hercules/.test(
              name,
            )
          ? 0.16
          : /dakota|ki21|ki67|b25|blenheim|vildebeest|sb2/.test(name)
            ? 0.3
            : /stuka|hurricane|bf109|il2|ki43|a5m|i16|buffalo|p40|typhoon|fw190|corsair|ki84|cr42|chute|vengeance|mustang|shooting|yak9|il10|p12|keystone|skyraider|dragonfly|phantom|mig21|siskin|atlas|fokker|harrier|skyhawk|dagger|pucara|warthog|strikeEagle|frogfoot/.test(
                  name,
                )
              ? 0.55
              : 1.1;
      o.position.set(((i % columns) - (columns - 1) / 2) * wide, 0, Math.floor(i / columns) * 6.4 - 14);
      o.scale.setScalar(big);
      o.rotation.y = window.turned ?? -0.6;
      o.updateMatrixWorld();
      crowd.put(name, o.matrixWorld, colour);
      const turret = turretOf(name);
      if (!turret) return;
      o.add(top);
      top.position.set(MOUNTS[name].x, MOUNTS[name].y, 0);
      top.rotation.y = 0.35;
      o.updateMatrixWorld();
      crowd.put(turret, top.matrixWorld, colour);
      o.remove(top);
    });
    crowd.done();
    const lens = new Lens(30, innerWidth / innerHeight, 1, 300);
    lens.position.set(0, 58, 64);
    lens.lookAt(0, 0, 11);
    world.frame = () => world.renderer.render(scene, lens);
    window.models = { crowd, o, top, names };
    return Object.fromEntries(FIGHTER_NAMES.map((n) => [n, MODELS[n].getAttribute("position").count / 3]));
  });
  console.log(counts);
  await page.waitForTimeout(400);
}
if (wants("sheet")) {
  for (const [name, turned] of [
    ["models-front", -0.6],
    ["models-back", 2.5],
  ]) {
    await page.evaluate((t) => (window.turned = t), turned);
    await sheet();
    await save(name);
  }
  await fresh();
}

/** Runs a war until there is a good fight, and holds it there: guns fire, but the sim waits. */
const fight = (hold = true) =>
  page.evaluate((hold) => {
    const { session, start, desk } = window.cna;
    delete session.advance;
    desk.settings.pieces = "both";
    start({ side: 2, strict: false, scenario: 0 });
    desk.set({ panel: null });
    session.paused = false;
    const armour = (b, side) =>
      [...session.units.values()]
        .filter((u) => u.side === side && Math.hypot(u.x - b.x, u.z - b.z) < 1.4)
        .reduce((sum, u) => sum + u.tanks, 0);
    for (let i = 0; i < 9000; i++) {
      session.debt = 10;
      session.advance(0.0001);
      const b = session.battles.find((b) => armour(b, 0) > 9 && armour(b, 1) > 4);
      if (!b) continue;
      if (hold) session.advance = () => {};
      return { x: b.x, z: b.z, tick: session.hud.tick };
    }
    return null;
  }, hold);
const look = (x, z, far) =>
  page.evaluate(
    ([x, z, far]) => (window.cna.world.camera.goTo(x, z, far), window.cna.world.camera.jump()),
    [x, z, far],
  );
if (wants("fight")) {
  const at = await fight();
  console.log("fight at", at);
  for (const far of [9, 16, 26]) {
    await look(at.x, at.z, far);
    await page.waitForTimeout(far === 9 ? 5000 : 1500);
    await save(`fight-${far}`);
    // Close up, without the panels.
    if (far !== 9) continue;
    await page.addStyleTag({ content: "#ui, #labels { visibility: hidden }" });
    await page.evaluate(() => (window.cna.world.overlay.strokes.mesh.visible = false));
    for (const n of [1, 2, 3]) {
      await page.waitForTimeout(1100);
      await page.screenshot({
        path: `.shots/fight-close-${n}.png`,
        clip: { x: 500, y: 200, width: 640, height: 400 },
      });
    }
    await page.addStyleTag({ content: "#ui, #labels { visibility: visible }" });
    await page.evaluate(() => (window.cna.world.overlay.strokes.mesh.visible = true));
  }
}
if (wants("modes")) {
  await fight();
  for (const [pieces, far] of [
    ["models", 60],
    ["models", 95],
    ["counters", 26],
  ]) {
    await page.evaluate((v) => (window.cna.desk.settings.pieces = v), pieces);
    const b = await page.evaluate(() => window.cna.session.battles[0] ?? { x: 40, z: 25 });
    await look(b.x + 6, b.z - 4, far);
    await page.waitForTimeout(2500);
    await save(`mode-${pieces}-${far}`);
  }
}
if (wants("march")) {
  await page.evaluate(() => {
    const { session, start, desk } = window.cna;
    delete session.advance;
    desk.settings.pieces = "both";
    start({ side: 2, strict: false, scenario: 0 });
    desk.set({ panel: null });
    session.paused = false;
  });
  await page.waitForTimeout(3000);
  for (const far of [9, 16]) {
    const at = await page.evaluate(() => {
      const list = [...window.cna.session.units.values()].filter((u) => u.state === 2);
      const u = list.toSorted((a, b) => b.tanks - a.tanks)[0];
      return u && [u.x, u.z];
    });
    if (at) await look(...at, far);
    await page.waitForTimeout(1200);
    await save(`march-${far}`);
  }
}
if (wants("time")) {
  const at = await fight(false);
  for (const [name, far, pieces] of [
    ["battle", 14, "both"],
    ["battle", 14, "counters"],
    ["battle", 30, "both"],
    ["battle", 30, "counters"],
    ["map", 80, "both"],
    ["map", 80, "models"],
    ["map", 80, "counters"],
  ]) {
    await page.evaluate((v) => (window.cna.desk.settings.pieces = v), pieces);
    await look(at.x, at.z, far);
    const times = await page.evaluate(async () => {
      const all = [];
      let last = performance.now();
      for (let i = 0; i < 300; i++) {
        await new Promise(requestAnimationFrame);
        const now = performance.now();
        if (i >= 60) all.push(now - last);
        last = now;
      }
      return all.sort((a, b) => a - b);
    });
    const info = await page.evaluate(() => window.cna.world.army.crowd.triangles);
    console.log(
      `${name} at ${far}, ${pieces}: ${times[120].toFixed(1)} ms, slowest 5% ${times[228].toFixed(1)} ms, ${info} triangles`,
    );
  }
}
console.log(errors.length ? errors.join("\n") : "no errors");
await browser.close();
