// What the things on the table share: ways to shape and dye them, and the room they mirror.
import * as THREE from "three";

/** Colours each corner of a shape by where it is. */
export function dye(
  g: THREE.BufferGeometry,
  at: (x: number, y: number, z: number, out: THREE.Color) => void,
) {
  const p = g.attributes.position;
  const colours = new Float32Array(p.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    at(p.getX(i), p.getY(i), p.getZ(i), c);
    c.toArray(colours, i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colours, 3));
  return g;
}
/** Moves each corner of a shape. */
export function bend(g: THREE.BufferGeometry, by: (v: THREE.Vector3) => void) {
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    by(v.fromBufferAttribute(p, i));
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/** The room, as the glaze and the steel see it: dim walls, a tall window and a lamp. */
function lit() {
  const [w, h] = [256, 128];
  const light = new Float32Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const [u, up] = [x / w, y / h];
      const wall = 0.1 + 0.22 * up;
      const pane = u > 0.6 && u < 0.72 && up > 0.6 && up < 0.84;
      const bars = Math.abs(u - 0.66) < 0.004 || Math.abs(up - 0.72) < 0.008;
      const window = pane && !bars ? 5 : 0;
      const lamp = 7 * Math.exp(-(((u - 0.2) * 9) ** 2) - ((up - 0.78) * 12) ** 2);
      light.set(
        [
          wall * 1.05 + window + lamp,
          wall * 0.92 + window * 0.97 + lamp * 0.8,
          wall * 0.75 + window * 0.9 + lamp * 0.5,
          1,
        ],
        (y * w + x) * 4,
      );
    }
  const map = new THREE.DataTexture(
    // Not every telephone can blend between full floats.
    Uint16Array.from(light, (v) => THREE.DataUtils.toHalfFloat(v)),
    w,
    h,
    THREE.RGBAFormat,
    THREE.HalfFloatType,
  );
  map.mapping = THREE.EquirectangularReflectionMapping;
  map.magFilter = map.minFilter = THREE.LinearFilter;
  map.needsUpdate = true;
  return map;
}

const room = lit();

/** Things that stand still on the table and mirror the room. */
export function still() {
  const group = new THREE.Group();
  const add = (g: THREE.BufferGeometry, look: THREE.MeshPhysicalMaterialParameters, shadow = true) => {
    const m = new THREE.MeshPhysicalMaterial({
      vertexColors: Boolean(g.attributes.color),
      envMap: room,
      envMapIntensity: 0.13,
      ...look,
    });
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  return { group, add };
}

/** How far the camera must be before the light version will do. */
const FAR = 34;
/** The same thing twice: once for close up, once with a fraction of the triangles. */
export function levels(make: (fine: boolean) => THREE.Group) {
  const lod = new THREE.LOD();
  lod.addLevel(make(true), 0);
  lod.addLevel(make(false), FAR, 0.06);
  return lod;
}
/** Closes a tube by drawing its first and last ring together. */
export function pinch(g: THREE.TubeGeometry) {
  const { radialSegments, tubularSegments } = g.parameters;
  const p = g.attributes.position;
  const ring = radialSegments + 1;
  for (const first of [0, tubularSegments * ring]) {
    const mid = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let i = 0; i < radialSegments; i++) mid.add(v.fromBufferAttribute(p, first + i));
    mid.divideScalar(radialSegments);
    for (let i = 0; i < ring; i++) p.setXYZ(first + i, mid.x, mid.y, mid.z);
  }
}
