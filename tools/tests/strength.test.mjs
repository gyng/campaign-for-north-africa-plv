// Which graphics cards are taken for slow ones.
import assert from "node:assert/strict";
import { test } from "node:test";
import { strengthOf } from "../../web/src/render/strength.ts";

test("graphics cards by their names", () => {
  const angle = (name) => `ANGLE (Maker, ${name} Direct3D11 vs_5_0 ps_5_0, D3D11)`;
  for (const [name, trees] of [
    [angle("NVIDIA GeForce RTX 3080 (0x00002206)"), "all"],
    [angle("AMD Radeon RX 6700M"), "all"],
    [angle("Intel(R) Arc(TM) A770 Graphics"), "all"],
    ["Apple M2", "all"],
    ["", "all"],
    [angle("Intel(R) UHD Graphics 620"), "fewer"],
    [angle("Intel(R) Iris(R) Xe Graphics"), "fewer"],
    [angle("AMD Radeon(TM) Graphics"), "fewer"],
    [angle("AMD Radeon 780M Graphics"), "fewer"],
    ["Mali-G78", "fewer"],
    ["ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", "few"],
    [angle("Microsoft Basic Render Driver"), "few"],
  ])
    assert.equal(strengthOf(name), trees, name);
});
