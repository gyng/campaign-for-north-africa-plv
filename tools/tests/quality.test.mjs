// Which graphics cards are taken for slow ones.
import assert from "node:assert/strict";
import { test } from "node:test";
import { graphicsAt, graphicsOf, limiter, strengthOf } from "../../web/src/render/quality.ts";
import { renew } from "../../web/src/ui/settings.ts";

test("graphics cards by their names", () => {
  const angle = (name) => `ANGLE (Maker, ${name} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  for (const [name, trees] of [
    [angle("NVIDIA GeForce RTX 3080 (0x00002206)"), "high"],
    [angle("AMD Radeon RX 6700M"), "high"],
    [angle("Intel(R) Arc(TM) A770 Graphics"), "high"],
    ["Apple M2", "high"],
    ["", "high"],
    [angle("Intel(R) Arc(TM) A770M Graphics"), "high"],
    [angle("AMD Radeon RX Vega 56"), "high"],
    [angle("AMD Radeon(TM) RX Vega 10 Graphics"), "medium"],
    [angle("AMD Radeon(TM) R7 Graphics"), "medium"],
    [angle("AMD Custom GPU 0405"), "medium"],
    [angle("Intel(R) UHD Graphics 620"), "medium"],
    [angle("Intel(R) Arc(TM) Graphics"), "medium"],
    [angle("Intel(R) Arc(TM) 140V GPU (16GB)"), "medium"],
    [angle("Intel(R) Iris(R) Xe Graphics"), "medium"],
    [angle("AMD Radeon(TM) Graphics"), "medium"],
    [angle("AMD Radeon 780M Graphics"), "medium"],
    ["Mali-G78", "medium"],
    ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", "low"],
    [angle("Microsoft Basic Render Driver"), "low"],
  ])
    assert.equal(strengthOf(name), trees, name);
});

test("a level stands for its parts, and a player's own parts for themselves", () => {
  const own = { scale: 0.5, shadows: "low", trees: "all", smoke: "less" };
  assert.deepEqual(graphicsOf({ ...own, quality: "own" }), { ...own, quality: "own" });
  assert.equal(graphicsOf({ ...own, quality: "high" }).scale, 1);
  assert.equal(graphicsOf({ ...own, quality: "low" }).shadows, "off");
  // Nothing is known of the card here.
  assert.deepEqual(graphicsOf({ ...own, quality: "auto" }), graphicsAt("high"));
});

test("who asked an older version for less does not get more", () => {
  assert.deepEqual(renew({ sharp: false, shadows: false }), {
    quality: "own",
    scale: 0.75,
    shadows: "off",
    trees: "fewer",
  });
  assert.equal(renew({ sharp: true, shadows: false, trees: "few" }).trees, "few");
  assert.deepEqual(renew({ sharp: true, shadows: true, trees: "auto" }), { shadows: "high" });
  assert.equal(renew({ sharp: true, shadows: true, trees: "all" }).quality, "own");
  const now = { quality: "low", scale: 1, shadows: "high", trees: "all", smoke: "all" };
  assert.deepEqual(renew(now), now);
});

test("the old first choice of signs goes, and a later choice of the same stays", () => {
  assert.equal(renew({ signs: "nato" }).signs, undefined);
  assert.equal(renew({ signs: "german" }).signs, "german");
  assert.equal(renew({ signs: "nato", since: 62 }).signs, "nato");
});

test("the limit on frames is met on any screen", () => {
  for (const [screen, rate, want] of [
    [144, 60, 60],
    [60, 60, 60],
    [59.94, 60, 59.94],
    [144, 144, 144],
    [60, 30, 30],
    [40, 60, 40],
    [60, 0, 60],
  ]) {
    const wanted = limiter();
    let n = 0;
    for (let i = 0; i < screen * 20; i++) n += wanted((i * 1000) / screen + Math.sin(i) * 0.4, rate);
    assert.ok(Math.abs(n / 20 - want) < 1, `${rate} on ${screen}: ${n / 20}`);
  }
});
