// What the shaders of things made by people share: noise, and the lines between boards, plates, bricks and tiles.
import * as THREE from "three";

/** All of it fades where it would be finer than a pixel. `own` is where a point is on its own model. */
export const WEAR = `
  varying vec3 own;
  float hash2(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float soft2(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1, 0)), f.x), mix(hash2(i + vec2(0, 1)), hash2(i + vec2(1, 1)), f.x), f.y); }
  /** 1 on the lines between whole numbers, as wide as \`w\`. */
  float seam(float v, float w) { float d = abs(fract(v - 0.5) - 0.5), e = fwidth(v);
    return (1.0 - smoothstep(w, w + e, d)) * (1.0 - smoothstep(0.25, 0.7, e)); }
  /** A number for each whole step, which turns to the middle where the steps are too fine to see. */
  float tone(vec2 p) { return mix(hash2(floor(p)), 0.5, smoothstep(0.35, 1.0, max(fwidth(p.x), fwidth(p.y)))); }
  vec3 facing() { return abs(normalize(cross(dFdx(own), dFdy(own)))); }`;

/** What is painted on the sides of a railway's wagons. White on nothing. */
function lettering(text: string) {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = [512, 128];
  const c = canvas.getContext("2d") as CanvasRenderingContext2D;
  c.fillStyle = "#fff";
  c.textBaseline = "middle";
  const [name, number] = text.split("|");
  c.font = "600 58px 'Noto Sans JP', 'Arial Narrow', Arial, sans-serif";
  c.fillText(name, 4, 36, 500);
  c.font = "500 46px 'Arial Narrow', Arial, sans-serif";
  c.fillText(number, 4, 96, 500);
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = 4;
  return t;
}

/** Engines (`iron`) and wagons, in metres: plates with rivets, or boards. With soot, rust, lime and brake dust. */
export function rolling(iron: boolean, text: string) {
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: iron ? 0.5 : 0.82,
    metalness: iron ? 0.18 : 0,
  });
  const marks = { value: lettering(text) };
  m.customProgramCacheKey = () => `rolling ${iron}`;
  m.onBeforeCompile = (s) => {
    s.uniforms.marks = marks;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 own; varying float lot;")
      .replace(
        "#include <begin_vertex>",
        "vec3 transformed = position; own = position; lot = instanceColor.r * 37.0;",
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nuniform sampler2D marks; varying float lot; float grease;\n${WEAR}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        vec3 face = facing(), paint = diffuseColor.rgb;
        float up = face.y, high = own.y;
        vec2 at = vec2(own.x, high);
        grease = 0.0;
        ${
          iron
            ? `// Plates of the boiler, tender and cab, with a row of rivets along each seam.
        float ring = own.x / 1.45;
        float rivets = seam(own.x / 0.11, 0.2) * seam(high / 0.11, 0.2) * step(abs(fract(ring - 0.5) - 0.5), 0.07);
        paint *= 1.0 - 0.35 * seam(ring, 0.012);
        paint += 0.05 * rivets;
        paint *= 0.82 + 0.4 * soft2(at * vec2(1.3, 2.1) + lot);
        // Lime where water ran over, and soot on everything that looks up.
        float drip = smoothstep(0.62, 0.9, soft2(vec2(own.x * 4.0 + lot, high * 0.7))) * smoothstep(0.7, 0.2, up);
        paint = mix(paint, vec3(0.3, 0.29, 0.27), 0.28 * drip * smoothstep(1.2, 2.4, high));
        paint = mix(paint, vec3(0.012), 0.5 * smoothstep(0.55, 0.95, up) * smoothstep(1.4, 2.6, high));
        grease = soft2(at * 3.0 + lot);`
            : `float wall = step(up, 0.5) * step(1.12, high) * step(high, 3.3);
        float along = face.x > face.z ? own.z : own.x;
        float dark = smoothstep(0.09, 0.03, max(paint.r, paint.g));
        // Boards that stand upright, each weathered in its own way, with a nail at each end.
        paint *= 1.0 + wall * (0.34 * tone(vec2(along / 0.17 + lot, floor(lot))) - 0.17);
        paint *= 1.0 - 0.5 * wall * seam(along / 0.17, 0.07);
        paint *= 1.0 - 0.2 * wall * smoothstep(0.55, 0.85, soft2(vec2(along * 5.0 + lot, high * 0.9)));
        // The roof is of sheets, black with soot in the middle.
        float roof = step(0.5, up) * step(3.2, high);
        paint *= 1.0 - 0.35 * roof * seam(own.x / 1.5, 0.02);
        paint *= mix(1.0, 0.62 + 0.55 * soft2(vec2(own.x * 0.8 + lot, own.z * 1.6)), roof);
        // Coal is lumps.
        float coal = dark * step(0.25, up) * step(1.8, high);
        paint = mix(paint, vec3(0.012 + 0.07 * pow(tone(own.xz * 5.5 + high * 3.0), 3.0)), coal);
        // Rust, from the iron and from the edge above.
        float bare = smoothstep(0.66, 0.84, soft2(at * vec2(2.6, 1.3) + lot * 1.7));
        paint = mix(paint, vec3(0.16, 0.07, 0.035), 0.5 * bare * step(1.0, high) * (1.0 - coal));
        // The owner and the number, on the left of each side.
        vec2 sign_ = vec2(own.x * sign(own.z) + 2.75, (high - 2.35) / 0.42) / vec2(1.7, 1.0);
        float on = step(face.x, face.z) * wall * step(abs(sign_.x - 0.5), 0.5) * step(abs(sign_.y - 0.5), 0.5) * step(1.2, abs(own.z));
        float ink = texture2D(marks, clamp(sign_, 0.0, 1.0)).a * on * (1.0 - dark);
        paint = mix(paint, vec3(0.74, 0.72, 0.66), 0.85 * ink * (0.7 + 0.3 * soft2(at * 9.0)));`
        }
        // Brake dust and the dirt of the line.
        float low = 1.0 - smoothstep(0.35, 1.5, high);
        paint = mix(paint, vec3(0.13, 0.085, 0.055), 0.55 * low * (0.55 + 0.6 * soft2(at * 2.4 + lot)));
        diffuseColor.rgb = paint;`,
      )
      .replace(
        "#include <roughnessmap_fragment>",
        "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + 0.3 * grease - 0.1 + 0.35 * low, 0.2, 1.0);",
      );
  };
  return m;
}

/** Buildings, in their own units, where a house is about half a unit wide. Courses of bricks, rows of tiles, stains
 * on plaster, boards. What a wall is made of is told by its colour. */
export const BUILT = `
  vec3 face = facing(), paint = diffuseColor.rgb;
  float lot = floor(own2.x * 97.0) + own2.y;
  float along = face.x > face.z ? own.z : own.x;
  float red = smoothstep(1.5, 2.2, paint.r / max(paint.b, 0.002)) * smoothstep(0.03, 0.07, paint.r);
  float pale = smoothstep(0.3, 0.5, min(paint.r, paint.g));
  vec3 wide = fwidth(own);
  // From afar none of this can be seen.
  if (max(wide.x, max(wide.y, wide.z)) > 0.12) {
  } else if (face.y < 0.35) {
    // Bricks or boards on a coloured wall. Plaster is stained from below, and under the eaves.
    float course = own.y * 46.0;
    vec2 brick = vec2(along * 17.0 + 0.5 * mod(floor(course), 2.0), course);
    paint *= 1.0 + (1.0 - pale) * (0.3 * tone(brick + lot) - 0.15);
    paint = mix(paint, vec3(0.35, 0.33, 0.3) * (0.3 + paint), 0.4 * (1.0 - pale) * red * max(seam(course, 0.09), seam(brick.x, 0.05)));
    paint *= 1.0 - 0.28 * (1.0 - pale) * (1.0 - red) * seam(course * 0.5, 0.07);
    float damp = (1.0 - smoothstep(0.0, 0.13, own.y - 0.05 * soft2(vec2(along * 11.0, lot)))) * step(0.0, own.y);
    paint = mix(paint, paint * vec3(0.62, 0.57, 0.48), 0.75 * damp);
    float run = smoothstep(0.55, 0.85, soft2(vec2(along * 26.0 + lot, own.y * 2.5)));
    paint *= 1.0 - 0.17 * run - 0.12 * smoothstep(0.45, 0.8, soft2(vec2(along, own.y) * 7.0 + lot));
  } else if (face.y < 0.97) {
    // Rows of tiles up the slope, or straw.
    float slope = own.y * 58.0;
    vec2 tile = vec2(along * 32.0 + 0.5 * mod(floor(slope), 2.0), slope);
    paint *= 0.86 + 0.28 * tone(tile + lot);
    paint *= 1.0 - 0.34 * seam(slope, 0.13) - 0.12 * seam(tile.x, 0.09);
    float moss = smoothstep(0.52, 0.8, soft2(own.xz * 6.0 + lot));
    paint = mix(paint, paint * 0.55 + vec3(0.018, 0.022, 0.01), 0.55 * moss);
  } else {
    // Flat roofs, decks and yards: patched, with dirt that water has gathered.
    vec2 slab = own.xz * 13.0;
    paint *= 0.9 + 0.2 * tone(slab + lot);
    paint *= 1.0 - 0.16 * max(seam(slab.x, 0.03), seam(slab.y, 0.03));
    paint *= 0.8 + 0.3 * soft2(own.xz * 5.0 + lot);
  }
  diffuseColor.rgb = paint;`;
