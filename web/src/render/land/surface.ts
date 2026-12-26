// How the ground looks: soil, stones, rock, salt, fields, roads, sea, and the paper it is all printed on.
import * as THREE from "three";
import { BRIGHT, type Country, PRINT, SEASON } from "../../data/look.ts";
import type { Land } from "./bake.ts";
import { COARSE, EDGE, FINE } from "./frame.ts";
import { CELLS, type grain, HEDGE } from "./grain.ts";
import { ROWS_TURNED } from "./bake.ts";
import { BANK, WATERS } from "./rivers.ts";
import { lifted } from "./tiles.ts";
import { WAY_REACH } from "./ways.ts";

/** Trees stand on the ground as models this near the camera, in hexes, and then give way to the painted ones. */
export const STANDS = [25, 31] as const;
/** Hexes from one crown of the jungle to the next. */
const BOUGHS = 0.17;
/** Hexes from one planted tree to the next. */
export const ROW = 0.1;

const HEAD = /* glsl */ `
#include <common>
varying vec3 spot;
uniform vec3 deep, shallow, foam;
uniform vec3 plainA, plainB, stonyA, stonyB, hillA, hillB, duneA, duneB, saltA, saltB, fieldA, fieldB, fieldC,
  rockA, rockB, beachA, scrubA, greenA, roadA, trackA, streetA;
uniform float time, clear, painted, flatmap, overprint, squares;
uniform vec3 printPage, printBlack, printBrown, printWater, printGrid, printSea, printCoast, printHills, printSand, printMarsh;
uniform vec4 degrees;
uniform sampler2D paint, fog, tints, slopes, dots, relief, bare, kindA, kindB, ways, marks, shore;
uniform vec2 size;
uniform vec3 storm, shower; uniform vec2 dawn;
#ifndef GREEN
uniform sampler2D falls;
#endif
/** The slope of the ground here, with the small stuff on it. */
vec2 tilt = vec2(0.0);
float gloss = 0.96;
float grain(vec2 p) { return texture2D(dots, p / 64.0).r; }
// The same from close by, where a branch may skip it.
float fine_(vec2 p) { return textureLod(dots, p / 64.0, 0.0).r; }
vec2 within(vec2 p, float fine, vec2 points) { return ((p + ${EDGE}.0) * fine + 0.5) / points; }
/** The height with the small stuff rubbed out, between sixteen points, so that contours have no corners. */
float calm(vec2 p) {
  vec2 points = vec2(textureSize(shore, 0));
  vec2 q = (p + ${EDGE}.0) * COARSE;
  vec2 i = floor(q), f = q - i;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w3 = f * f * f / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 low = w0 + w1, high_ = w2 + w3;
  vec2 A = (i - 0.5 + w1 / low) / points, B = (i + 1.5 + w3 / high_) / points;
  return low.y * (low.x * textureLod(shore, A, 0.0).g + high_.x * textureLod(shore, vec2(B.x, A.y), 0.0).g) +
    high_.y * (low.x * textureLod(shore, vec2(A.x, B.y), 0.0).g + high_.x * textureLod(shore, B, 0.0).g);
}
#ifdef GREEN
uniform highp sampler2DArray growth;
/** How far the leaves have turned, and how much snow lies. */
uniform vec2 season;
// Snow on high mountains only: from which height, and how much.
uniform vec2 caps;
// Hexes from the land that are under ice now, and how much of a river is.
uniform vec2 ice;
uniform float thin;
uniform vec3 jungleA, jungleB, woodA, woodB, gloom, groveA, groveB, riceA, riceB, riceC, bund, ploughed, ditch, riverA,
  riverB, bank, brook, snowA, turnedA, stubbleA, printWood, printLeaf, printRice;
const mat2 ROWS = mat2(${Math.cos(ROWS_TURNED).toFixed(4)}, ${(-Math.sin(ROWS_TURNED)).toFixed(4)}, ${Math.sin(ROWS_TURNED).toFixed(4)}, ${Math.cos(ROWS_TURNED).toFixed(4)});
/**
 * Water drawn out along its current: noise that is blurred along it, so that it lies in streaks, and is carried down it.
 * Two copies take turns, because one that went on for ever would be torn apart in the bends. Slopes are in y and z.
 */
vec4 afloat(vec2 p, vec2 way, float fast, float fine) {
  vec4 all = vec4(0.0);
  for (int k = 0; k < 2; k++) {
    float beat = fract(time * 0.11 + float(k) * 0.5);
    vec2 from = p - way * (beat - 0.5) * fast + float(k) * 7.31;
    vec4 one = vec4(0.0);
    // Each step is most of a cell of the noise, so the streaks are some four times as long as wide.
    for (int i = -2; i <= 2; i++) one += texture2D(dots, from * fine + way * float(i) * 0.013);
    all += one * 0.2 * (1.0 - abs(beat * 2.0 - 1.0));
  }
  return all;
}
/** What stands on a field. In autumn the grain is cut, and then the land is ploughed. */
vec3 crop(vec4 plot) {
  vec3 grain_ = mix(fieldB, stubbleA, smoothstep(0.0, 0.3, season.x));
  grain_ = mix(grain_, ploughed, smoothstep(0.3, 0.8, season.x) * step(0.4, plot.a));
  vec3 grass = mix(fieldA, stubbleA * 0.8, season.x * 0.5);
  vec3 c = plot.r < CROPS.x ? grass : plot.r < CROPS.y ? grain_ : plot.r < CROPS.z ? mix(fieldC, grass, season.x) : ploughed;
  return mix(c, fieldA, 0.15) * (0.92 + 0.16 * plot.a);
}
#endif
/** One if x is above a, with an edge as soft as a pixel. */
float over(float a, float x) { float w = max(fwidth(x), 1e-4); return smoothstep(a - w, a + w, x); }
`;

const BODY = /* glsl */ `
#include <color_fragment>
vec2 at = spot.xz;
float pixel = length(fwidth(at)) * 0.7;
float close = 1.0 - smoothstep(0.012, 0.045, pixel);
float afar = smoothstep(0.02, 0.07, pixel);

// Three sizes of the same small textures, turned so that they never line up.
vec4 tiny = texture2D(tints, at * 0.83);
vec4 small = texture2D(tints, mat2(0.8, 0.6, -0.6, 0.8) * at * 0.21 + 0.3);
vec4 broad = texture2D(tints, mat2(0.6, -0.8, 0.8, 0.6) * at * 0.047 + 0.7);

vec2 fineAt = within(at, FINE, vec2(textureSize(relief, 0)));
vec4 shape = texture2D(relief, fineAt);
#ifdef GREEN
vec4 shores = texture2D(bare, within(at, WATERS, vec2(textureSize(bare, 0))));
vec4 base = vec4(0.0, shores.b, 0.0, shores.a);
#else
vec4 base = texture2D(bare, fineAt);
#endif
vec2 ragged = at + (vec2(small.a, small.r) - 0.5) * 0.5 + (tiny.ra - 0.5) * 0.12;
vec2 kindAt = within(ragged, FINE, vec2(textureSize(relief, 0)));
vec4 a = texture2D(kindA, kindAt), b = texture2D(kindB, kindAt);
vec4 mark = texture2D(marks, within(at, MARKS, vec2(textureSize(marks, 0))));
vec4 coast = texture2D(shore, within(at, COARSE, vec2(textureSize(shore, 0))));
float shoreOff = coast.r;
float steep = length(shape.xy);
float height = spot.y;

// The coast. Below zero is sea. A little noise keeps it ragged at any zoom.
vec4 way = texture2D(ways, fineAt) * vec4(1.0, 2.0, 1.0, 1.0) * REACH;
float edge = max(base.g, 0.14 - min(way.r, min(way.b, way.a))) + (small.r - 0.5) * 0.09 + (tiny.r - 0.5) * 0.05;
float wet = 1.0 - over(0.0, edge);

// Soil by the kind of ground.
float mottle = smoothstep(0.25, 0.75, broad.a * 0.55 + small.a * 0.45);
vec3 land = mix(plainA, plainB, mottle);
float stones = tiny.g;
float gravel = smoothstep(0.15, 0.85, b.g + (broad.a - 0.5) * 0.5 + (small.r - 0.5) * 0.35);
land = mix(land, mix(stonyA, stonyB, smoothstep(0.3, 0.7, small.a * 0.6 + broad.r * 0.4)), gravel * 0.9);
float hills = smoothstep(0.25, 0.6, a.r + a.g);
float high = smoothstep(0.3, 0.65, a.g);
// The Jebel is green near the sea. Hills in the desert are bare.
#ifdef GREEN
float rain = DEW;
#else
float rain = b.a;
#endif
vec3 turf = mix(hillA, hillB, smoothstep(0.25, 0.75, small.a));
land = mix(land, mix(mix(stonyB, rockA, 0.4), turf, rain), hills * 0.85);
float sand = smoothstep(0.35, 0.65, a.b);
land = mix(land, mix(duneB, duneA, clamp(0.5 - shape.x * 0.55 + (small.r - 0.5) * 0.25, 0.0, 1.0)), sand);

// Bushes, seen from above as a darker nap. The nearer ones stand on it as models.
float bush = smoothstep(0.52, 0.72, small.r * 0.5 + tiny.a * 0.5);
float wood = rain * hills * (0.45 + 0.4 * high) * (1.0 - smoothstep(0.7, 1.5, steep));
land = mix(land, greenA, wood * (0.35 + 0.65 * smoothstep(0.35, 0.65, tiny.r * 0.5 + small.a * 0.5)));
float thorn = (1.0 - hills) * (1.0 - sand) * (1.0 - a.a) * (1.0 - b.r);
land = mix(land, scrubA, thorn * bush * (0.1 + 0.3 * rain));

#ifdef GREEN
// Fields in strips. The pattern is finer than a pixel from afar, so there it becomes one colour.
vec4 plot = texture(growth, vec3(at / PLOTS, 1.0), -1.0);
float hedge = plot.g * HEDGE;
float farm = smoothstep(0.35, 0.6, b.r);
float brim = mix(EDGES, HEDGES, farm);
#ifdef HEDGED
// Between the hedges each field has a crop of its own. The open plain beyond is sown block by block, most of it with corn.
plot.r = mix(0.66 + 0.33 * plot.b, plot.r, step(0.5, farm));
plot.a = mix(plot.b, plot.a, step(0.5, farm));
#endif
float lines_ = (1.0 - smoothstep(brim * 0.7, brim * 1.2 + pixel * 0.9, hedge + (tiny.r - 0.5) * 0.006)) * (1.0 - 0.75 * smoothstep(0.02, 0.06, pixel));
float blur = smoothstep(0.03, 0.09, pixel) * 0.7;
float swamp = smoothstep(0.3, 0.6, a.a + (small.r - 0.5) * 0.3);
float paddy = smoothstep(0.4, 0.6, b.a + (small.r - 0.5) * 0.12);
float open = (1.0 - hills) * (1.0 - sand) * (1.0 - gravel) * (1.0 - swamp) * (1.0 - paddy);
float tilled = max(open * step(0.001, TILLED) * step(plot.b, TILLED) * (1.0 - smoothstep(0.35, 0.7, steep)), farm);
vec3 usual = (fieldA * CROPS.x + fieldB * (CROPS.y - CROPS.x) + fieldC * (CROPS.z - CROPS.y) + ploughed * (1.0 - CROPS.z));
vec3 field = mix(crop(plot), usual, blur * 0.7) * (0.92 + 0.16 * tiny.r);
field = mix(field, ditch, lines_ * 0.85);
land = mix(land, field, tilled * 0.9);
// Rice: young, ripe, or still under water, between low banks.
vec4 rice = texture(growth, vec3(at / (PLOTS * 0.72) + 0.37, 1.0), -1.0);
float bunds = (1.0 - smoothstep(0.006, 0.012 + pixel * 0.8, rice.g * HEDGE * 0.72)) * (1.0 - 0.75 * smoothstep(0.02, 0.06, pixel));
float under = step(rice.r, FLOODED), gold = step(rice.a, RIPE);
vec3 young = mix(riceA, riceB, gold * 0.7) * (0.93 + 0.14 * rice.a) * (0.9 + 0.2 * tiny.r);
vec3 sheet_ = mix(riceC, riceA, 0.3 + 0.45 * smoothstep(0.4, 0.62, tiny.a * 0.5 + rice.a * 0.5));
vec3 meanRice = mix(mix(riceA, riceB, RIPE * 0.7), riceC, FLOODED * 0.6);
vec3 terrace = mix(mix(young, sheet_, under), meanRice, blur);
terrace = mix(terrace, bund, bunds * 0.8);
land = mix(land, terrace, paddy);
float mirror = paddy * under * (1.0 - bunds) * (1.0 - blur);
// A bog: moss and reeds round dark pools.
float pools = swamp * smoothstep(0.56, 0.62, small.r * 0.55 + tiny.a * 0.3 + broad.a * 0.2);
land = mix(land, mix(saltB, saltA, smoothstep(0.3, 0.7, small.a * 0.6 + tiny.r * 0.4)), swamp);
land = mix(land, mix(riverB, saltB, 0.35) * 0.85, pools * 0.8);
// Planted trees in rows, on bare soil.
float estate = smoothstep(0.4, 0.6, -mark.b);
float seen = length(vViewPosition), standing = 1.0 - smoothstep(STANDS.x, STANDS.y, seen * thin);
vec2 row = abs(fract(ROWS * at / ROW) - 0.5);
float dots_ = mix(1.0 - smoothstep(0.2, 0.46, length(row)), 0.88, smoothstep(0.012, 0.026, pixel));
land = mix(land, mix(mix(plainB, groveB, 0.35 + 0.4 * small.a), groveA * (0.76 - 0.32 * smoothstep(0.012, 0.024, pixel) + 0.3 * tiny.r), dots_ * (1.0 - 0.6 * standing)), estate * 0.95);
// Woods from above. The models stand on this near the camera, and from afar it is all there is.
float cover = smoothstep(0.3, 0.7, mark.b + (small.r - 0.5) * 0.45 + (tiny.r - 0.5) * 0.25);
float jungly = clamp(mark.a, 0.0, 1.0);
vec4 crown = jungly > 0.5 ? texture(growth, vec3(at * CROWN + 0.4, 0.0)) : texture(growth, vec3(at * CROWN * 1.5, 0.0));
float kind = mix(crown.a, small.a, 0.4 + 0.3 * afar);
vec3 leafy = mix(mix(woodB, turnedA, season.x * (0.55 + 0.45 * crown.a)), mix(stubbleA, gloom, 0.45), season.y * 0.8);
vec3 lit_ = mix(mix(woodA, leafy, smoothstep(FIRS - 0.08, FIRS + 0.08, kind)), mix(jungleA, jungleB, smoothstep(0.3, 1.1, kind)), jungly);
lit_ *= (0.78 + 0.44 * broad.a) * mix(1.0, 0.85, jungly);
vec3 canopy = mix(gloom, lit_, smoothstep(0.12, 1.0, crown.b));
land = mix(land, mix(canopy, mix(gloom, lit_, 0.08), standing * 0.9), cover);
#endif

// Rock where it is steep, in bands, with sand in the hollows below.
float bands = texture2D(tints, vec2(height * 1.7 + small.r * 0.12, 0.37 + dot(at, vec2(0.02, 0.013)))).a;
float cliffy = base.a;
float craggy = smoothstep(ROCK, ROCK + 0.6, steep + (tiny.b - 0.5) * 0.5 + cliffy * 0.25) * (1.0 - sand);
float strata = sin((height + small.r * 0.07 + tiny.r * 0.02) * 95.0);
vec3 rock = mix(rockB, rockA, clamp(bands * 0.6 + tiny.b * 0.5 + strata * 0.16 * (1.0 - afar) - 0.05, 0.0, 1.0));
rock *= 1.0 - 0.32 * smoothstep(0.55, 1.0, strata) * (1.0 - afar);
land = mix(land, rock, craggy * 0.92);
float drift = smoothstep(0.012, 0.05, shape.w) * (1.0 - smoothstep(0.4, 0.9, steep)) * (1.0 - wood * 0.7) * DRIFTS;
land = mix(land, mix(plainA, duneA, 0.35), drift * 0.55 * (1.0 - a.a));

// Dry river beds: pale stones in the middle, bushes along the banks.
float bed = smoothstep(0.42, 0.8, mark.r + (small.r - 0.5) * 0.25);
float shoulder = smoothstep(0.08, 0.35, mark.r) * (1.0 - bed);
#ifdef GREEN
#ifndef ARID
land = mix(land, greenA, max(shoulder, bed) * 0.4 * (1.0 - sand) * (1.0 - cover) * (1.0 - tilled));
#endif
#ifdef ARID
// A desert with rivers: here the beds are pale and dry, and the flats by the sea have a crust of salt and not of moss.
land = mix(land, scrubA, shoulder * bush * 0.55 * (1.0 - sand));
land = mix(land, mix(plainA, beachA, 0.4), bed * 0.6 * (1.0 - sand));
float sabkha = swamp * (1.0 - smoothstep(9.0, 13.0, shoreOff));
vec3 crust = mix(mix(beachA, plainB, 0.45), mix(beachA, vec3(1.0), 0.3), smoothstep(0.2, 0.7, broad.a * 0.5 + small.r * 0.5));
land = mix(land, crust * (0.8 + 0.25 * smoothstep(0.35, 0.6, tiny.b)), sabkha);
#endif
#ifdef RUNS
// Stone runs: boulders side by side with dark gaps between them, and grass along the edges.
float heap = smoothstep(0.1, 0.3, mark.r + (small.r - 0.5) * 0.3 + (tiny.r - 0.5) * 0.25);
float gaps = mix(smoothstep(0.32, 0.5, tiny.b * 0.55 + grain(at * 31.0) * 0.45), 0.75, afar);
land = mix(land, mix(rockB * 0.6, rockA, gaps) * (0.85 + 0.3 * tiny.r), heap * 0.95);
#endif
#else
land = mix(land, scrubA, shoulder * bush * 0.55 * (1.0 - sand));
land = mix(land, mix(plainA, beachA, 0.4), bed * 0.6 * (1.0 - sand));
#endif

// Salt pans: a white crust, cracked into plates, and damp brown rims.
float salt = smoothstep(0.35, 0.62, a.a + (broad.a - 0.5) * 0.25);
#ifndef GREEN
vec3 crust = mix(saltB, saltA, smoothstep(0.2, 0.7, broad.a * 0.5 + small.r * 0.5));
crust *= mix(1.0, 0.8 + 0.25 * smoothstep(0.35, 0.6, tiny.b), 0.8);
land = mix(land, saltB * 0.82, smoothstep(0.12, 0.4, a.a) * (1.0 - salt) * 0.8);
land = mix(land, crust, salt);

// The Delta: small wet fields between ditches.
float farm = smoothstep(0.35, 0.6, b.r);
if (farm > 0.0) {
  // Strips in blocks. Every block is ploughed its own way, and has its own width of strip.
  vec2 lie = mat2(0.94, 0.34, -0.34, 0.94) * at * 1.15 + (broad.ra - 0.5) * 0.9;
  vec2 block = floor(lie);
  float luck = textureLod(dots, (block * 5.0 + 0.5) / 64.0, 0.0).r;
  vec2 plot = fract(lie);
  plot = (luck < 0.5 ? plot : plot.yx) * vec2(2.0 + floor(luck * 7.0) * 0.5, 5.0);
  vec2 cut = abs(fract(plot) - 0.5);
  float pick = textureLod(dots, (floor(plot) * 3.0 + block * 11.0 + 0.5) / 64.0, 0.0).r;
  vec3 crop = pick < 0.4 ? fieldA : pick < 0.68 ? fieldB : fieldC;
  crop *= 0.9 + 0.2 * tiny.r;
  float w = clamp(pixel * 4.0, 0.05, 0.4);
  crop = mix(crop, mix(fieldA, fieldC, 0.35), 0.45 + 0.3 * afar);
  crop = mix(crop, fieldC * 0.62, smoothstep(0.5 - w, 0.5, max(cut.x, cut.y)) * 0.4 * (1.0 - 0.6 * afar));
  land = mix(land, crop, farm);
}
#endif
// Gardens under the palms of an oasis, and the pale trodden ground of a town.
#ifdef GREEN
float street = smoothstep(0.3, 0.75, mark.g + (small.r - 0.5) * 0.6);
#else
land = mix(land, mix(greenA, fieldA, small.r), smoothstep(0.25, 0.7, mark.b * 1.3 - 0.1 + (small.a - 0.5) * 1.1 + (tiny.r - 0.5) * 0.4) * smoothstep(0.0, 0.2, mark.b) * 0.8);
float street = smoothstep(0.3, 0.75, mark.g * (1.0 - 0.45 * mark.b) + (small.r - 0.5) * 0.6);
#endif
land = mix(land, streetA * (0.92 + 0.16 * tiny.r), street * 0.72);

// Soil, stones and ripples up close.
float loose = 1.0 - max(sand, salt);
land *= 0.86 + 0.28 * mix(small.r, tiny.r, 0.6);
land = mix(land, mix(rockA, rockB, small.r) * (0.8 + 0.5 * stones), smoothstep(0.1, 0.4, stones) * loose * (0.18 * STONY + 0.6 * max(gravel, craggy)) * (1.0 - farm) * (1.0 - street * 0.6));
vec4 lean = texture2D(slopes, at * 0.83) - 0.5;
vec4 lean2 = texture2D(slopes, mat2(0.8, 0.6, -0.6, 0.8) * at * 0.21 + 0.3) - 0.5;
lean2.xy = lean2.xy * mat2(0.8, 0.6, -0.6, 0.8);
lean2.zw = lean2.zw * mat2(0.8, 0.6, -0.6, 0.8);
tilt = shape.xy * (1.0 + 0.35 * afar + 0.5 * sand);
tilt += (lean.xy * (0.35 + 0.75 * gravel) + lean2.xy * 0.4) * loose * (1.0 - street * 0.5);
tilt += (lean.zw * 1.1 + lean2.zw * 0.9) * craggy;
// From afar there are no ripples to work out.
if (pixel < 0.02) {
float ripple = (at.x * 0.93 - at.y * 0.36 + fine_(at * 1.7) * 0.09 + fine_(at * 0.5 + 5.0) * 0.4) * 88.0;
float sandy = max(sand, STONY * (1.0 - gravel) * loose * smoothstep(0.55, 0.75, broad.a) * 0.4 * (1.0 - hills)) * (1.0 - smoothstep(0.008, 0.02, pixel));
tilt += vec2(0.93, -0.36) * cos(ripple + sin(ripple) * 0.5) * 0.2 * sandy * smoothstep(0.25, 0.65, small.a);
}
tilt += lean.xy * 0.22 * sand;
#ifdef GREEN
// Rows of corn and furrows, each plot its own way. Meadows have none, and rice stands in shorter ones.
if (pixel < 0.018 && max(tilled, paddy) > 0.0) {
  float rowed = max(tilled * step(CROPS.x, plot.r), paddy * (1.0 - under) * 0.6) * (1.0 - lines_) * (1.0 - bunds * paddy);
  float turn = (paddy > 0.5 ? rice.a : plot.a) * 6.2831853;
  vec2 across_ = vec2(cos(turn), sin(turn));
  float furrow = dot(at, across_) * 185.0 + (small.r - 0.5) * 5.0;
  rowed *= (1.0 - smoothstep(0.007, 0.016, pixel)) * (1.0 - cover) * (1.0 - street);
  tilt += across_ * cos(furrow) * 0.2 * rowed;
  land *= 1.0 + 0.08 * sin(furrow) * rowed;
}
tilt = mix(tilt, shape.xy * 0.8 + (crown.xy - 0.5) * (2.6 - 1.6 * standing), cover * (1.0 - craggy));
tilt = mix(tilt, vec2(0.0), mirror * 0.9);
gloss = mix(gloss, 0.42, max(mirror, pools * 0.8));
#endif

// Shade in the gullies and at the foot of slopes.
land *= mix(vec3(0.5, 0.45, 0.46), vec3(1.0), smoothstep(-0.1, 1.0, shape.z));
land *= 1.0 + clamp(-shape.w * 2.2, -0.14, 0.16);

// Cliffs that turn away from the sun would be black. Light from the plain below reaches them.
float facing = dot(normalize(vec3(-shape.x, 1.0, -shape.y)), vec3(-0.569, 0.689, -0.449));
land *= 1.0 + vec3(1.75, 1.25, 0.8) * max(craggy, sand * 0.9) * smoothstep(0.3, -0.4, facing);

// Roads have dusty shoulders and ragged edges. Tracks are two ruts. Neither gets too thin to see from afar.
way.g = abs(way.g - REACH);
float worn = (tiny.r - 0.5) * 0.035 + (small.r - 0.5) * 0.012;
float half_ = max(0.045, pixel * 0.95);
float road = 1.0 - smoothstep(half_ * 0.75, half_ * 1.1 + 0.008, way.r + worn);
float verge = 1.0 - smoothstep(0.05, 0.15 + pixel, way.r + worn * 2.0);
land = mix(land, streetA, verge * 0.5);
vec3 tar = roadA * (0.85 + 0.35 * tiny.r) * (1.0 - 0.16 * close * (1.0 - smoothstep(0.0, 0.012, abs(way.r - 0.024))));
tar = mix(tar, plainA, 0.55 * smoothstep(0.55, 0.8, small.a * 0.6 + tiny.a * 0.4) + 0.08);
float path = 1.0 - smoothstep(0.03, 0.12, way.b + worn);
float thin = max(0.011, pixel * 0.5);
float ruts = (1.0 - smoothstep(thin * 0.5, thin * 1.5, abs(way.g - 0.034) + worn * 0.25)) * step(way.b, 0.09);
float mapLine = 1.0 - smoothstep(pixel * 0.55, pixel * 1.3, way.b);
land = mix(land, streetA, path * 0.3);
land = mix(land, trackA, max(ruts * (0.6 + 0.3 * tiny.r), mapLine * smoothstep(0.02, 0.05, pixel) * 0.75));
land = mix(land, tar, road * 0.92);
float bedding = 1.0 - smoothstep(0.022, 0.035 + pixel * 0.6, way.a + worn * 0.4);
land = mix(land, rockB * 0.75, bedding * 0.8);
float paved = max(max(road, path * 0.7), bedding);
tilt = mix(tilt, shape.xy * 0.6, paved * 0.8);

#ifdef GREEN
// Snow lies thinly at first, and less under trees and on roads.
float peaks = caps.y * smoothstep(caps.x - 0.25, caps.x + 0.45, height + (broad.a - 0.5) * 0.5 + (small.r - 0.5) * 0.3);
float white = smoothstep(0.0, 0.4, max(season.y, peaks) * 1.45 - 0.45 * mix(small.r, broad.a, 0.5)) * (1.0 - 0.75 * paved) * (1.0 - cover * (0.85 - 0.45 * crown.b)) * (1.0 - tilled * lines_ * 0.45) * (1.0 - 0.3 * tilled * plot.a);
land = mix(land, snowA * (0.94 + 0.1 * tiny.r), white * 0.93);
tilt = mix(tilt, shape.xy, white * 0.5);
// Water that flows. From afar a river is never thinner than a line, or it could not be read.
vec2 banks = mix(vec2(BANKS.x), vec2(BANKS.y), shores.rg);
banks += (small.r - 0.5) * 0.022 + (tiny.r - 0.5) * 0.012;
float broadly = step(banks.g, banks.r + 0.002);
// The banks: mud of no even width, and here and there none at all, with wet ground at the water.
float silt = smoothstep(0.3, 0.75, broad.a * 0.45 + small.r * 0.55);
float mud = (1.0 - smoothstep(0.0, 0.012 + 0.085 * silt * small.a, banks.r)) * (0.35 + 0.65 * silt);
land = mix(land, greenA, (1.0 - smoothstep(0.04, 0.2, banks.g)) * 0.35 * (1.0 - road));
land = mix(land, mix(bank, beachA, 0.3 * tiny.r), mud * broadly * 0.85 * (1.0 - road));
land *= 1.0 - 0.42 * (1.0 - smoothstep(0.0, 0.022, banks.r)) * broadly * (1.0 - road);
#endif

// The shore: dry sand, then wet sand, then foam, shallows and the deep.
float flat_ = 1.0 - smoothstep(0.5, 1.1, steep);
float beach = (1.0 - smoothstep(0.03, 0.13, edge)) * flat_ * (1.0 - road);
land = mix(land, beachA * (0.92 + 0.16 * tiny.r), beach * 0.85);
float lap = 0.5 + 0.5 * sin(time * 0.7 + small.r * 9.0 + broad.a * 20.0);
land *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.022 + 0.016 * lap, edge));

if (wet > 0.0) {
  float off = max(-shoreOff, 0.0) + (broad.r - 0.5) * 0.5 + (small.r - 0.5) * 0.14;
  float depth = max(-edge * 0.8, off - 0.1);
  float shelf = 1.0 - exp(-max(depth, 0.0) * 1.15);
  vec3 sea = mix(shallow, deep, clamp(shelf, 0.0, 1.0));
  // Pale sand and dark weed show through where it is shallow.
  float clearSea = exp(-max(depth, 0.0) * 5.0);
  sea = mix(sea, mix(beachA, shallow, 0.55), clearSea * 0.6);
  sea *= 1.0 - 0.28 * smoothstep(0.5, 0.7, small.a) * exp(-max(depth, 0.0) * 2.2);
  // Lines along the coast, as a printer draws water.
  float line = off * 5.5;
  float hair = max(pixel * 5.5 * 0.7, 0.05);
  float drawn = 1.0 - smoothstep(hair * 0.5, hair * 1.4, abs(fract(line) - 0.5));
  sea = mix(sea, foam, drawn * (1.0 - smoothstep(0.4, 3.6, line)) * 0.16);
  vec4 swell = texture2D(dots, mat2(0.9, 0.43, -0.43, 0.9) * at * vec2(0.1, 0.17) + vec2(time * 0.006, time * 0.013));
  vec4 chop = texture2D(dots, mat2(0.7, -0.71, 0.71, 0.7) * at * vec2(0.33, 0.55) - vec2(time * 0.017, -time * 0.012));
  float wave = 0.055 + 0.03 * sin(time * 0.8 + grain(at) * 9.0);
  float lace = smoothstep(0.35, 0.75, grain(at * 9.0 + time * 0.25) * 0.5 + tiny.r * 0.5);
  float surf = smoothstep(-wave, -0.006, edge) * (0.25 + 0.75 * lace);
  surf = max(surf, (1.0 - smoothstep(0.008, 0.02, abs(edge + wave + 0.03))) * lace * 0.6);
  sea = mix(sea, foam, surf * 0.8);
  tilt = mix(tilt, (swell.yz - 0.5) * 0.3 + (chop.yz - 0.5) * 0.26 * (1.0 - afar * 0.6), wet);
  gloss = mix(0.96, 0.62, wet);
#ifdef GREEN
  if (ice.x > 0.0) {
    // Snow blown thin over grey ice, with cracks, and floes along the open water.
    float out_ = max(-shoreOff, 0.0) + (broad.r - 0.5) * 0.7 + (small.r - 0.5) * 0.35;
    float floes = smoothstep(0.06, -0.06, out_ - ice.x + (tiny.r - 0.5) * 0.3);
    float blown = smoothstep(0.32, 0.62, texture2D(dots, mat2(0.86, 0.5, -0.5, 0.86) * at * vec2(0.09, 0.3)).r * 0.6 + small.a * 0.4);
    vec3 sheet = mix(vec3(0.60, 0.70, 0.76), snowA * 0.98, 0.35 + 0.6 * blown);
    float crack = 1.0 - smoothstep(0.004, 0.012 + pixel * 0.5, abs(small.r - 0.5) * 0.5 + abs(broad.a - 0.5) * 0.08);
    sheet *= 1.0 - 0.16 * crack * (1.0 - afar * 0.7);
    sea = mix(sea, sheet, floes);
    tilt = mix(tilt, vec2(0.0), floes * wet);
    gloss = mix(gloss, 0.8, floes * wet);
  }
#endif
  land = mix(land, sea, wet);
}
#ifdef GREEN
float flows = (1.0 - over(pixel * mix(0.35, 0.8, broadly), banks.r)) * mix((1.0 - paved) * (1.0 - 0.45 * cover) * (1.0 - 0.5 * smoothstep(0.03, 0.07, pixel)), 1.0, broadly);
// Its silt is carried a little way out to sea.
flows *= 1.0 - wet * smoothstep(-0.1, 0.9, -shoreOff + (small.r - 0.5) * 0.5);
if (flows > 0.0) {
  vec2 way = coast.ba * broadly;
  float swift = min(length(way), 1.0);
  float into = max(-banks.r, 0.0);
  float mid = smoothstep(0.0, 0.12, into);
  // Long slow streaks, and small quick ones that are only worth their price close up.
  vec4 slow = afloat(at, way, 0.5 + 0.35 * mid, 0.085);
  vec4 quick = afar < 1.0 ? afloat(at + 3.7, way, 0.3 + 0.3 * mid, 0.33) : vec4(0.5);
  float streak = (slow.r - 0.5) * 3.0 + (quick.r - 0.5) * 1.3 * (1.0 - afar);
  // The bed falls away from the banks at once on one side and slowly on another, and silt lies over the shallow part.
  float deeper = smoothstep(0.0, 0.07 + 0.09 * silt, into + (small.a - 0.5) * 0.03);
  vec3 shoal = mix(riverA, bank, 0.45) * (0.72 + 0.3 * silt);
  vec3 stream = mix(shoal, mix(riverA, riverB * 0.62, clamp(0.82 + streak * 0.5, 0.0, 1.0)), deeper) * (1.0 + streak * 0.16);
  float bar = smoothstep(0.5, 0.6, broad.r * 0.45 + small.a * 0.55 + streak * 0.1) * (1.0 - smoothstep(0.05, 0.11, into)) * broadly;
  stream = mix(stream, mix(bank, beachA, 0.45), bar * 0.6);
  stream = mix(brook, stream, broadly);
  // The middle of a lake is as clear as the sea.
  float open_ = smoothstep(-0.16, -0.29, banks.g) * (1.0 - swift * 0.8);
  stream = mix(stream, mix(riverB, deep, 0.4 + 0.3 * broad.a) * (0.85 + 0.3 * small.a), open_);
  // Broken foam where the water rubs along the bank.
  float rub = (1.0 - smoothstep(0.003, 0.016, into)) * smoothstep(0.42, 0.62, quick.r * 0.7 + tiny.r * 0.3);
  stream = mix(stream, foam, rub * 0.4 * broadly * close);
  // The sky lies on water that is looked at from the side, and more so where the bank shades nothing.
  vec3 eye = normalize(cameraPosition - spot);
  vec2 lean = ((slow.yz - 0.5) * 0.6 + (quick.yz - 0.5) * 1.1 * (1.0 - afar)) * (1.0 + swift * 1.4);
  float facing = clamp(dot(eye, normalize(vec3(-lean.x, 1.0, -lean.y))), 0.0, 1.0);
  stream = mix(stream, vec3(0.5, 0.62, 0.7), (0.05 + 0.75 * pow(1.0 - facing, 3.0)) * broadly);
  vec3 cap = snowA * (0.88 + 0.12 * smoothstep(0.3, 0.7, small.r));
  float shut = ice.y * smoothstep(1.0 - ice.y, 1.2 - ice.y, 0.35 + 0.65 * small.a);
  stream = mix(stream, cap, shut);
  lean *= 1.0 - shut;
  land = mix(land, stream, flows);
  tilt = mix(tilt, lean * mix(0.35, 0.8, broadly), flows);
  gloss = mix(gloss, 0.44, flows);
}
#endif
diffuseColor.rgb = land;

// The same ground as a printed staff map, in the manner of the War Office sheets: cream paper, brown contours, a
// pale sea with blue sprayed along the coast. Its lines and letters are drawn over it (render/print).
if (overprint > 0.0) {
  vec3 page = printPage;
#ifdef GREEN
  edge = min(edge, banks.g - pixel);
  wet = max(wet, 1.0 - over(0.0, banks.g - pixel));
#endif
  float level = calm(at);
  // Layers of height, each with an even tint. High ground is buff, and the pans below the sea are green.
  float buff = smoothstep(0.42, 0.44, level) * 0.38 + smoothstep(0.66, 0.68, level) * 0.42;
  page = mix(page, printHills, buff * (1.0 - sand));
  page = mix(page, printMarsh, salt * 0.72);
  page = mix(page, printMarsh, farm * 0.5);
  page = mix(page, printSand, smoothstep(0.45, 0.5, a.b) * 0.62);
  // Dunes are rows of small bows, and salt marsh is short blue dashes.
  float hair = max(pixel * 0.9, 0.012);
  float open_ = 1.0 - smoothstep(0.05, 0.09, pixel);
  vec2 dune = at * vec2(1.15, 1.7) + vec2(0.5 * mod(floor(at.y * 1.7), 2.0), 0.0);
  vec2 bow = (fract(dune) - vec2(0.5, 0.32)) / vec2(1.15, 1.7);
  float arc = (1.0 - smoothstep(hair * 0.6, hair * 1.5, abs(length(bow) - 0.17))) * step(0.03, bow.y);
  page = mix(page, printBrown, arc * smoothstep(0.5, 0.6, a.b) * 0.55 * open_);
  vec2 dash = vec2(at.x * 1.5 + 0.5 * mod(floor(at.y * 3.2), 2.0), at.y * 3.2);
  float wetland = step(fract(dash.x), 0.58) * (1.0 - smoothstep(hair * 1.9, hair * 4.2, abs(fract(dash.y) - 0.5)));
  page = mix(page, printWater, wetland * salt * 0.6 * open_);
#ifdef GREEN
  // Woods are green with a scatter of trees: round ones, and pointed ones for firs. Plantations are dots in rows.
  page = mix(page, printWood, cover * 0.75);
  vec2 stand = at * vec2(2.3, 2.7) + vec2(0.5 * mod(floor(at.y * 2.7), 2.0), 0.0);
  float chance = textureLod(dots, (floor(stand) * 5.0 + 0.5) / 64.0, 0.0).r;
  vec2 tree = (fract(stand) - 0.5) / vec2(2.3, 2.7) + (vec2(chance, fract(chance * 7.3)) - 0.5) * 0.1;
  float ink = max(pixel * 0.75, 0.007);
  float round_ = abs(length(tree + vec2(0.0, 0.02)) - 0.05) - ink * 0.5;
  float trunk = max(abs(tree.x) - ink * 0.5, abs(tree.y - 0.055) - 0.025);
  float peak = abs(max(abs(tree.x) * 1.7 + tree.y * 0.75 - 0.028, tree.y - 0.03)) - ink * 0.6;
  float sign_ = min(chance < FIRS * (1.0 - jungly) ? peak : round_, trunk);
  float signs = (1.0 - smoothstep(-pixel * 0.4, pixel * 0.6, sign_)) * step(fract(chance * 13.7), 0.45 + 0.4 * jungly);
  page = mix(page, printLeaf, signs * smoothstep(0.6, 0.9, cover) * 0.85 * open_);
  float planted = 1.0 - smoothstep(0.022, 0.03 + pixel, length(fract(ROWS * at / (ROW * 2.0)) - 0.5) * ROW * 2.0);
  page = mix(page, mix(printWood, printLeaf, planted * open_), estate * (0.45 + 0.3 * planted * open_));
  // Rice is short dashes on a pale wash.
  page = mix(page, printRice, paddy * 0.8);
  vec2 reed = vec2(at.x * 3.2 + 0.5 * mod(floor(at.y * 4.6), 2.0), at.y * 4.6);
  float blades = step(fract(reed.x), 0.4) * (1.0 - smoothstep(hair * 2.4, hair * 5.0, abs(fract(reed.y) - 0.5)));
  page = mix(page, printWater, blades * paddy * 0.55 * open_);
#endif
  // Contours, every fourth one heavier. Where they would run together only the heavy ones are left.
  // The first is above the desert, which is flat but for small swells.
  float rise = (level - 0.23) * 10.5, step_ = fwidth(rise) + 1e-4;
  float thinLine = 1.0 - smoothstep(0.45, 1.25, abs(fract(rise + 0.5) - 0.5) / step_);
  float thickLine = 1.0 - smoothstep(0.8, 1.7, abs(fract(rise * 0.25 + 0.5) - 0.5) * 4.0 / step_);
  float drawn = max(thinLine * 0.5 * smoothstep(0.42, 0.2, step_), thickLine * 0.72 * smoothstep(1.6, 0.8, step_));
  page = mix(page, printBrown, drawn * step(-0.5, rise) * (1.0 - sand * 0.6));
  // The sea: a pale tint, and a spray of blue that thins out from the coast.
  float out_ = max(-shoreOff, 0.0) + (small.r - 0.5) * 0.3;
  float spray = exp(-out_ * 0.42);
  float speck = grain(at * 27.0 + 3.0) * 0.6 + grain(at * 12.0) * 0.4;
  spray = mix(spray, smoothstep(0.62, 0.38, speck - spray * 0.55 + 0.27), 0.45 * open_);
  page = mix(page, mix(printSea, printCoast, clamp(spray, 0.0, 1.0) * 0.92), wet);
  float shoreline = 1.0 - smoothstep(pixel * 0.7, pixel * 1.7, abs(edge) / max(length(vec2(dFdx(edge), dFdy(edge))) / pixel, 0.3));
  page = mix(page, printWater, shoreline * 0.9);
  // The purple grid of 100 kilometres, with tens close up. Whole degrees meet in small crosses.
  vec2 hundred = abs(fract(at / squares + 0.5) - 0.5) * squares;
  vec2 ten = abs(fract(at / squares * 10.0 + 0.5) - 0.5) * squares * 0.1;
  float ruled = (1.0 - smoothstep(pixel * 0.5, pixel * 1.2, min(hundred.x, hundred.y))) * 0.42;
  ruled = max(ruled, (1.0 - smoothstep(pixel * 0.4, pixel * 1.1, min(ten.x, ten.y))) * 0.2 * (1.0 - smoothstep(0.014, 0.024, pixel)));
  page = mix(page, printGrid, ruled);
  vec2 whole = vec2(at.x / degrees.z + degrees.x, at.y / degrees.w - degrees.y);
  vec2 cross_ = abs(fract(whole + 0.5) - 0.5) * degrees.zw;
  float arms = step(max(cross_.x, cross_.y), 0.34) * (1.0 - smoothstep(pixel * 0.5, pixel * 1.2, min(cross_.x, cross_.y)));
  page = mix(page, printBlack, arms * 0.55);
  // The paper itself is a little uneven.
  page *= (0.975 + 0.05 * mix(tiny.r, broad.a, 0.5)) * LAMP;
  // Over the land it is ink: the colours of the ground come through, and so do its light and shade.
  float shade = clamp(dot(diffuseColor.rgb, vec3(0.33)) / 0.36, 0.55, 1.25);
  vec3 laid = mix(diffuseColor.rgb, page * mix(shade, 1.0, 0.25), mix(COVER, INK_WET, wet));
  laid = mix(laid, printBrown * 0.8, drawn * step(-0.5, rise) * (1.0 - wet) * 0.85);
  laid = mix(laid, printWater, shoreline * 0.9);
  laid = mix(laid, printGrid, ruled);
  diffuseColor.rgb = mix(laid, page, flatmap);
  tilt *= 1.0 - flatmap;
  gloss = mix(gloss, 0.96, flatmap);
}

// What nobody sees now is darker and greyer.
vec2 tex = vec2((at.x + 0.5) / size.x, (at.y / 0.8660254 + 0.5) / (size.y / 0.8660254));
vec2 one = 0.75 / size;
float lit = texture2D(fog, tex).r * 0.28;
for (int i = 0; i < 6; i++) {
  float turn = float(i) * 1.0471976;
  lit += texture2D(fog, tex + vec2(cos(turn), sin(turn)) * one).r * 0.12;
}
lit = max(smoothstep(0.1, 0.9, lit), clear);
vec3 dim = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))), 0.35) * vec3(0.66, 0.67, 0.7);
// On paper it is only a thin wash of grey.
dim = mix(dim, diffuseColor.rgb * vec3(0.86, 0.87, 0.89), flatmap);
diffuseColor.rgb = mix(dim, diffuseColor.rgb, lit);

// A layer painted over the map, with a brush's uneven edge.
if (painted > 0.01) {
  vec2 brush = (vec2(grain(at * 1.7), grain(at * 1.7 + 19.0)) - 0.5) * 0.9;
  vec4 wash = texture2D(paint, tex + brush / size);
  wash *= painted * (0.86 + 0.28 * grain(at * 5.0)) * step(0.0, spot.y + 0.02);
  float light = 0.55 + 0.9 * dot(diffuseColor.rgb, vec3(0.33));
  diffuseColor.rgb = diffuseColor.rgb * (1.0 - min(wash.a, 1.0)) + pow(wash.rgb / max(wash.a, 0.01), vec3(2.2)) * light * min(wash.a, 1.0);
}

// Under a sandstorm: long snakes of sand along the ground, and the shade in front of the wall.
float front = storm.x + shower.x > 0.0 ? at.x + (grain(at * 0.13 + time * 0.02) - 0.5) * 9.0 : at.x;
float band = storm.x * smoothstep(storm.y - 4.0, storm.y + 4.0, front) * (1.0 - smoothstep(storm.z - 4.0, storm.z + 4.0, front));
if (storm.x > 0.01) {
  float ahead = storm.x * max(smoothstep(storm.y - 7.0, storm.y - 1.0, front) * (1.0 - smoothstep(storm.y - 1.0, storm.y + 3.0, front)),
    smoothstep(storm.z - 3.0, storm.z + 1.0, front) * (1.0 - smoothstep(storm.z + 1.0, storm.z + 7.0, front)));
  vec2 wind = at - vec2(time * 1.4, time * 0.25);
  wind.y += 0.5 * grain(at * 0.6 + vec2(time * 0.1, 0.0));
  float snakes = grain(wind * vec2(0.5, 2.4)) * 0.6 + grain(wind * vec2(1.3, 6.5) - vec2(time, 0.0)) * 0.4;
  float haze = grain(wind * vec2(0.22, 0.4));
  diffuseColor.rgb *= 1.0 - 0.3 * ahead;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72, 0.53, 0.31), band * (0.18 + 0.3 * haze));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.75, 0.48), band * smoothstep(0.52, 0.78, snakes) * 0.6);
}
// Rain makes the ground dark and smooth. Close up there are puddles, with rings where drops hit them.
float soaked = shower.x * smoothstep(shower.y - 4.0, shower.y + 3.0, front) * (1.0 - smoothstep(shower.z - 3.0, shower.z + 4.0, front));
#ifndef GREEN
if (shower.x > 0.0) soaked *= smoothstep(0.1, 0.8, texture2D(falls, tex).r);
#endif
if (soaked > 0.0) {
  float dry = 1.0 - soaked * (0.36 + 0.16 * grain(at * 0.5 + 3.0));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(0.33))), soaked * 0.18) * vec3(dry * 0.95, dry * 0.98, dry * 1.06);
  float pool = smoothstep(0.7, 0.78, grain(at * 3.1 + 3.0) * 0.6 + grain(at * 9.0) * 0.4) * step(0.0, spot.y) * (1.0 - smoothstep(0.02, 0.05, pixel));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.55, 0.6, 0.68), soaked * pool);
  gloss = mix(gloss, 0.5, soaked * mix(0.25, 1.0, pool));
  vec2 cell = at * 10.0, id = floor(cell);
  float dice_ = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
  float beat = fract(time * 1.5 + dice_);
  float ring = abs(length(fract(cell) - 0.5 + (dice_ - 0.5) * 0.4) - beat * 0.34);
  diffuseColor.rgb += (1.0 - smoothstep(0.0, 0.05, ring)) * (1.0 - beat) * soaked * 0.1 * (1.0 - smoothstep(0.012, 0.022, pixel));
}
float cloud = grain(at * 0.16 - vec2(time * 0.05, time * 0.012)) * 0.65 + grain(at * 0.45 - vec2(time * 0.07, 0.0)) * 0.35;
diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(0.58, 0.74, cloud) * (1.0 - flatmap);
diffuseColor.rgb *= mix(dawn.x, dawn.y, clamp(at.x / size.x, 0.0, 1.0));

// It is a map on a table: folds, a neat line and a margin.
vec2 sheet = (at + 0.5) / size * vec2(6.0, 2.0);
vec2 fold = abs(fract(sheet + 0.5) - 0.5) * size / vec2(6.0, 2.0);
float crease = max(1.0 - smoothstep(0.0, 0.09, fold.x), 1.0 - smoothstep(0.0, 0.09, fold.y));
float slope = max(smoothstep(0.9, 0.0, fold.x) * sign(fract(sheet.x + 0.5) - 0.5), smoothstep(0.9, 0.0, fold.y) * sign(fract(sheet.y + 0.5) - 0.5));
diffuseColor.rgb *= 1.0 + slope * 0.05 - crease * 0.12;
vec2 rims = min(at + 0.5, size - 0.5 - at);
float rim = min(rims.x, rims.y);
if (rim < -1.5 + grain(at * 6.0) * 0.03) discard;
vec3 card = vec3(0.79, 0.7, 0.52) * (0.93 + 0.1 * tiny.r);
float neat = max(1.0 - smoothstep(0.02, 0.04, abs(rim + 0.05)), 1.0 - smoothstep(0.05, 0.07, abs(rim + 0.3)));
float ruler = step(-0.28, rim) * step(rim, -0.05) * step(0.5, fract((rims.x < rims.y ? at.y : at.x) / 5.0));
card = mix(card, vec3(0.05, 0.04, 0.03), max(neat, ruler * 0.85));
// The printed sheet has its own frame, and runs on past this.
card = mix(card, printPage * LAMP, overprint);
float printed = smoothstep(-0.02, 0.0, rim);
diffuseColor.rgb = mix(card, diffuseColor.rgb, printed);
tilt *= printed;
gloss = mix(0.96, gloss, printed);
`;

const dyes = (list: Record<string, string>) =>
  Object.fromEntries(Object.entries(list).map(([name, c]) => [name, { value: new THREE.Color(c) }]));
/** What the shader has to know of a wet country. */
function rules({ green }: Country) {
  if (!green) return { ROCK: "0.55", STONY: "1.0", DRIFTS: "1.0" };
  const n = (v: number) => v.toFixed(4);
  return {
    GREEN: "",
    ...(green.runs && { RUNS: "" }),
    ...(green.arid && { ARID: "" }),
    DEW: green.arid ? "0.0" : "1.0",
    ROCK: n(green.rock),
    STONY: green.arid ? "0.8" : "0.15",
    DRIFTS: green.arid ? "0.9" : "0.2",
    PLOTS: n(green.plots.wide),
    HEDGE: n(HEDGE),
    EDGES: n(green.edges),
    HEDGES: n(green.hedges ?? green.edges),
    ...(green.hedges && { HEDGED: "1" }),
    CROPS: `vec3(${green.crops.map(n).join(", ")})`,
    TILLED: n(green.tilled),
    FLOODED: n(green.flooded),
    RIPE: n(green.ripe),
    FIRS: n(green.firs),
    CROWN: n(1 / (CELLS * BOUGHS)),
    ROW: n(ROW),
    STANDS: `vec2(${STANDS.map(n).join(", ")})`,
    WATERS: n(WATERS),
    BANKS: `vec2(${BANK.map(n).join(", ")})`,
  };
}

export function surface(land: Land, small: ReturnType<typeof grain>, uniforms: Record<string, unknown>) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.96 });
  const { country } = land;
  m.defines = {
    ...m.defines,
    FINE: `${FINE}.0`,
    COARSE: `${COARSE}.0`,
    MARKS: `${land.marksFine}.0`,
    REACH: WAY_REACH,
    LAMP: BRIGHT,
    // How much of the land the print covers. Fields and woods are worth seeing, and sand is not.
    COVER: country.green ? 0.34 : 0.68,
    // Rivers and lakes are too narrow to lose any of their light to it.
    INK_WET: country.green ? "mix(0.34, 0.12, flows)" : "0.5",
    ...rules(country),
  };
  const colours = dyes({ ...country.land, ...country.water });
  const wetter = country.green && {
    ...dyes(country.green.colours),
    ...dyes({
      snowA: SEASON.snow,
      turnedA: country.green.leaves ? SEASON.bare : SEASON.turned,
      stubbleA: SEASON.stubble,
    }),
    growth: { value: small.growth },
  };
  const inks = Object.fromEntries(
    // The sand of Iwo Jima was black.
    Object.entries({ ...PRINT, ...(land.look === "ash" && { sand: "#6f6761" }) }).map(([name, c]) => [
      `print${name[0].toUpperCase()}${name.slice(1)}`,
      { value: new THREE.Color(c) },
    ]),
  );
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, colours, inks, uniforms, wetter, {
      tints: { value: small.tints },
      slopes: { value: small.slopes },
      dots: { value: small.dots },
      relief: { value: land.relief },
      bare: { value: land.ground },
      kindA: { value: land.kindA },
      kindB: { value: land.kindB },
      ways: { value: land.ways },
      marks: { value: land.marks },
      shore: { value: land.shore },
    });
    lifted(s, land.tall);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", HEAD)
      .replace("#include <color_fragment>", BODY)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = gloss;")
      .replace(
        "#include <normal_fragment_maps>",
        "normal = normalize((viewMatrix * vec4(-tilt.x, 1.0, -tilt.y, 0.0)).xyz);",
      );
  };
  return m;
}
