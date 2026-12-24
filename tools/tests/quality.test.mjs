// Which graphics cards are taken for slow ones.
import assert from "node:assert/strict";
import { test } from "node:test";
import { graphicsAt, graphicsOf, strengthOf } from "../../web/src/render/quality.ts";

test("graphics cards by their names", () => {
  const angle = (name) => `ANGLE (Maker, ${name} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  for (const [name, trees] of [
    [angle("NVIDIA GeForce RTX 3080 (0x00002206)"), "high"],
    [angle("AMD Radeon RX 6700M"), "high"],
    [angle("Intel(R) Arc(TM) A770 Graphics"), "high"],
    ["Apple M2", "high"],
    ["", "high"],
    [angle("Intel(R) UHD Graphics 620"), "medium"],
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
