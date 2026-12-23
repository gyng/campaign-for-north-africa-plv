// Photographs of the war: the scene as it stands, without counters, names or lines, on a canvas of their own.
import * as THREE from "three";

/** From a rise nearby, from among the men, out of an aircraft, or of the map on the table at headquarters. */
export type View = "rise" | "close" | "air" | "map";
/** Where to stand. Without `aim` it is the main camera's own view. `unit`: who the picture is of. */
export type Shot = {
  wide: number;
  high: number;
  aim?: { x: number; z: number };
  view?: View;
  unit?: number;
};
export type Job = Shot & { done: (picture: HTMLCanvasElement) => void };

/**
 * Hexes from the subject, how steeply the camera looks down, how much a second picture may turn, in radians, and
 * the distance of the main camera at which miniatures have the size that suits the picture.
 */
export const VIEWS: Record<View, { back: number; steep: number; turn: number; far: number }> = {
  rise: { back: 4.6, steep: 0.46, turn: 0.7, far: 14 },
  close: { back: 1.5, steep: 0.2, turn: 1, far: 5 },
  air: { back: 7.5, steep: 1.25, turn: 3, far: 14 },
  // Turned only a little, so that the names can be read.
  map: { back: 12.5, steep: 0.72, turn: 0.35, far: 17 },
};
/** The lens is never nearer to the ground than this. */
const LOW = 0.16;

/** Points a lens at a place, from the south and a little to one side. */
export function stand(
  lens: THREE.PerspectiveCamera,
  view: View,
  x: number,
  z: number,
  level: (x: number, z: number) => number,
) {
  const { back, steep, turn } = VIEWS[view];
  const ground = Math.max(level(x, z), 0);
  const first = Math.sin(x * 12.9 + z * 78.2) * turn;
  const spot = (side: number) => {
    const flat = Math.cos(steep) * back;
    const [px, pz] = [x + Math.sin(side) * flat, z + Math.cos(side) * flat];
    return new THREE.Vector3(
      px,
      Math.max(ground + Math.sin(steep) * back, Math.max(level(px, pz), 0) + LOW),
      pz,
    );
  };
  // How far hills stand up into the line of sight.
  const hidden = (from: THREE.Vector3) =>
    Math.max(
      ...[0.2, 0.35, 0.5, 0.65, 0.8].map((s) => {
        const [px, pz] = [from.x + (x - from.x) * s, from.z + (z - from.z) * s];
        return level(px, pz) - (from.y + (ground + 0.08 - from.y) * s);
      }),
    );
  // The photographer walks round until no hill is in the way.
  const spots = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.1].map((more) => spot(first + more));
  const best = spots.find((s) => hidden(s) <= 0) ?? spots.toSorted((a, b) => hidden(a) - hidden(b))[0];
  lens.position.copy(best);
  // From close by, the men stand in the lower half and the country behind them shows.
  lens.lookAt(x, ground + (view === "close" ? 0.1 : 0), z);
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
  // Printed ink leaves the screen half see-through, and a viewer with a white page would show that.
  picture
    .getContext("2d", { alpha: false })
    ?.drawImage(domElement, 0, domElement.height - high, wide, high, 0, 0, wide, high);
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
