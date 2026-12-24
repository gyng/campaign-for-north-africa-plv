// The war as the page holds it, without a page: the clock, orders, saves, and every campaign.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Film } from "../../web/src/sim/film.ts";
import { WATCHER } from "../../web/src/sim/session.ts";
import { campaign, core, frames, session, town } from "./war.mjs";

test("the clock runs, stops, and runs faster", async () => {
  const s = await session();
  s.begin(1, 0);
  frames(s, 2);
  const slow = s.hud.tick;
  assert.ok(Math.abs(slow - 2 * s.catalog.tickHz) <= 1, `${slow} ticks`);
  s.setPaused(true);
  frames(s, 1);
  assert.equal(s.hud.tick, slow);
  s.setSpeed(4);
  assert.equal(s.paused, false, "a speed also starts the clock");
  frames(s, 2);
  assert.ok(Math.abs(s.hud.tick - slow - 8 * s.catalog.tickHz) <= 1, `${s.hud.tick} ticks`);
});

test("full real time has no pause and no speeds", async () => {
  const s = await session();
  s.begin(1, 0, { strict: true });
  s.setPaused(true);
  s.setSpeed(4);
  assert.deepEqual([s.paused, s.speed], [false, 1]);
  frames(s, 1);
  assert.ok(s.hud.tick > 5);
});

test("orders are taken while the war stands still, and carried out when it runs", async () => {
  const s = await session();
  s.begin(1, 0);
  s.setPaused(true);
  const unit = () => s.units.get(0);
  const [near, far] = [town(s, "agedabia").hex, town(s, "benghazi").hex];
  const from = unit().hex;
  assert.equal(s.send("move", 0, near), 0);
  assert.equal(unit().goal, near);
  assert.equal(s.send("queue", 0, far), 0);
  assert.equal(unit().last, far);
  assert.equal(unit().hex, from);
  s.run(150);
  assert.notEqual(unit().hex, from);
  s.send("delegate", 0, 1);
  assert.equal(unit().delegated, 1);
  // What the sim turns down is not in the save.
  const orders = s.log.length;
  assert.notEqual(s.send("move", 0, 0), 0);
  assert.equal(s.log.length, orders);
});

test("a save, and a new sim under the war, give the same war", async () => {
  const s = await session();
  s.begin(7, 0);
  s.appoint("hard", "bold");
  s.send("move", 0, town(s, "agedabia").hex);
  s.run(400);
  s.send("delegate", 1, 1);
  s.run(900);
  const was = s.core.digest();
  const save = JSON.parse(JSON.stringify(s.save));
  s.run(100);
  assert.notEqual(s.core.digest(), was);
  s.load(save);
  assert.equal(s.core.digest(), was);
  assert.deepEqual(s.general(1), { skill: "hard", temper: "bold" });
  s.setPaused(true);
  s.setSpeed(2);
  s.swap(await core());
  assert.equal(s.core.digest(), was);
  assert.deepEqual([s.paused, s.speed, s.hud.tick], [false, 2, save.tick]);
  let last = 0;
  await s.loadSlowly(save, async (share) => void (last = share));
  assert.equal(s.core.digest(), was);
  assert.ok(last < 1 && !s.loading);
});

test("a watcher leads nobody and sees both sides", async () => {
  const s = await session();
  s.begin(1, WATCHER);
  assert.deepEqual(new Set(s.mine.map((u) => u.side)), new Set([0, 1]));
  s.begin(1, 1);
  assert.deepEqual(new Set(s.mine.map((u) => u.side)), new Set([1]));
});

test("every campaign can be watched and played, on its own map", async () => {
  const s = await session();
  for (const [scenario, { key, kind }] of s.catalog.scenarios.entries()) {
    if (kind === "draft") continue;
    for (const side of [WATCHER, 0, 1]) {
      s.begin(3, side, { scenario });
      s.run(100);
      assert.equal(s.scene.key, key);
      assert.ok(s.core.here(scenario), key);
      assert.ok(s.mine.length > 0, `${key} has nobody for side ${side}`);
      for (const u of s.units.values()) assert.ok(Number.isFinite(u.x + u.z + u.men), `${key}, unit ${u.id}`);
    }
  }
});

test("the end of a war is told, with its film", async () => {
  const s = await session();
  s.begin(5, 0, { scenario: campaign(s, "derna") });
  s.core.computer(0, true);
  const news = [];
  s.onEvent = (e) => news.push(e.type);
  // The page counts ticks and tells of every third one, but always of the last.
  let told = false;
  s.watch(() => (told ||= s.over));
  while (!s.over) s.advance(0.1);
  assert.ok(told);
  assert.equal(news.filter((n) => n === "over").length, 1);
  const film = new Film(s);
  assert.ok(film.stills.length > 20 && film.end > film.start, `${film.stills.length} stills`);
  const { tick } = s.hud;
  frames(s, 1);
  assert.equal(s.hud.tick, tick, "nothing runs on");
});

test("the dev menu's orders are part of the war, and of its save", async () => {
  const s = await session();
  s.begin(9, 0);
  s.run(50);
  assert.equal(s.cheats.used, false);
  // Somewhere that nobody holds by standing there. The page does not see everybody, so it asks.
  const free = s.towns.findIndex((t, i) => t.side === 0 && s.send("give", i, 1) === 0);
  assert.equal(s.send("drop", 0, s.catalog.towns[free].hex), 0);
  assert.equal(s.units.get(0).hex, s.catalog.towns[free].hex);
  assert.equal(s.send("weather", 3), 0);
  const few = s.units.size;
  assert.equal(s.send("reveal", 0, 1), 0);
  s.run(1);
  assert.ok(s.units.size > few, "the enemy is seen");
  assert.ok(s.cheats.used && s.cheats.bare[0] && s.cheats.led[1]);
  s.run(200);
  const [digest, save] = [s.core.digest(), structuredClone(s.save)];
  const again = await session();
  again.load(save);
  assert.equal(again.core.digest(), digest);
  assert.deepEqual(again.cheats, s.cheats);
  assert.equal(s.send("finish", 2), 0);
  assert.equal(s.hud.over, 2);
  s.begin(9, 0);
  assert.equal(s.cheats.used, false, "a new war is clean");
});
