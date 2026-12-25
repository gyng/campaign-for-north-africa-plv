// Draws the coasts of the campaign page's world map: `node tools/world.mjs land.geojson`. The coasts are Natural
// Earth's at 1:110 million, which are in the public domain: https://www.naturalearthdata.com
import { readFileSync, writeFileSync } from "node:fs";
import { FRAME, INSET, south as below, spot } from "../web/src/data/atlas.ts";

const { features } = JSON.parse(readFileSync(process.argv[2], "utf8"));
const rings = features.flatMap(({ geometry: { type, coordinates } }) =>
  type === "Polygon" ? [coordinates[0]] : coordinates.map((p) => p[0]),
);
/** All coasts in a frame, as one path. */
const draw = ([west, south, east, north], place) => {
  const inside = ([x, y]) => x > west && x < east && y > south && y < north;
  const near = rings.filter((ring) => ring.some(inside));
  const path = near.map((ring) => {
    // What lies far outside only has to close the shape.
    const points = ring.map(([x, y]) =>
      place(Math.min(Math.max(x, west - 8), east + 8), Math.min(Math.max(y, south - 8), north + 8)),
    );
    const steps = points.map((p) => p.map(Math.round).join(" ")).filter((p, i, all) => p !== all[i - 1]);
    return `M${steps.join("L")}Z`;
  });
  return path.join("");
};
const [path, far] = [draw(FRAME, spot), draw(INSET.frame, below)];
writeFileSync(
  "web/src/data/coasts.ts",
  `// Made by tools/world.mjs from Natural Earth, which is in the public domain.\nexport const COASTS =\n  "${path}";\nexport const FAR_COASTS =\n  "${far}";\n`,
);
console.log(`${path.length} and ${far.length} characters`);
