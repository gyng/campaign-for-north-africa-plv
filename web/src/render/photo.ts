// Photographs of the war: the scene as it stands, without counters, names or lines, on a canvas of their own.
import * as THREE from "three";

/** Where to stand. Without `aim` it is the main camera's own view. */
export type Shot = { wide: number; high: number; aim?: { x: number; z: number } };
export type Job = Shot & { done: (picture: HTMLCanvasElement) => void };

/** Hexes from the subject, how steeply the camera looks down, and how much a second picture may turn, in radians. */
const [BACK, STEEP, TURN] = [4.6, 0.46, 0.7];

/** Points a lens at a place, low and from the south, a little to one side. */
export function stand(lens: THREE.PerspectiveCamera, x: number, z: number, ground: number) {
  const turn = Math.sin(x * 12.9 + z * 78.2) * TURN;
  const flat = Math.cos(STEEP) * BACK;
  lens.position.set(x + Math.sin(turn) * flat, ground + Math.sin(STEEP) * BACK, z + Math.cos(turn) * flat);
  lens.lookAt(x, ground, z);
}

/** Draws one picture through the main renderer. The caller draws the main view again after it. */
export function expose(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  lens: THREE.PerspectiveCamera,
  { wide, high }: Shot,
) {
  const ratio = renderer.getPixelRatio();
  const size = renderer.getSize(new THREE.Vector2());
  const { domElement } = renderer;
  // A small picture fits in a corner of the screen, and that spares two changes of size.
  const corner = domElement.width >= wide && domElement.height >= high;
  lens.aspect = wide / high;
  lens.updateProjectionMatrix();
  renderer.shadowMap.needsUpdate = true;
  if (corner) {
    renderer.setViewport(0, 0, wide / ratio, high / ratio);
    renderer.setScissor(0, 0, wide / ratio, high / ratio);
    renderer.setScissorTest(true);
  } else {
    renderer.setPixelRatio(1);
    renderer.setSize(wide, high, false);
  }
  renderer.render(scene, lens);
  const picture = document.createElement("canvas");
  [picture.width, picture.height] = [wide, high];
  picture.getContext("2d")?.drawImage(domElement, 0, domElement.height - high, wide, high, 0, 0, wide, high);
  if (corner) {
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
  } else {
    renderer.setPixelRatio(ratio);
    renderer.setSize(size.x, size.y, false);
  }
  renderer.shadowMap.needsUpdate = true;
  return picture;
}
