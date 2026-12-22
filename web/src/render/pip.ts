// Small live views of the map, for news and for the unit picked. Each is drawn into a corner of the main canvas
// before the main view, and copied from there to its own canvas in the page.
import * as THREE from "three";
import type { Army } from "./army.ts";
import type { Camera } from "./camera.ts";
import type { Fx } from "./fx.ts";

/** What a view looks at: a place, or a unit that it follows. */
export type Aim = { x: number; z: number } | { unit: number };
type View = { frame: HTMLCanvasElement; aim: Aim };

/** How far back it stands over a place: least, most, and as a share of the main camera's distance. */
const [NEAR, MOST, SHARE] = [12, 24, 0.45];
/** Beside a unit it stands close and low, and drifts around it. */
const CLOSE = 2.5;
const LOW = 0.6;
const DRIFT = 0.5;
/** Hexes around the unit that get shadows. */
const SHADE = 4;

export class Pip {
  private views = new Map<string, View>();
  private lens = new THREE.PerspectiveCamera(32, 16 / 9, 0.1, 300);
  private at = new THREE.Vector3();
  private time = 0;
  private odd = false;

  /** Without a frame the view is gone. */
  show(name: string, frame: HTMLCanvasElement | null, aim?: Aim) {
    if (frame && aim) this.views.set(name, { frame, aim });
    else this.views.delete(name);
  }
  /** The unit that is followed now. */
  get followed() {
    for (const { aim } of this.views.values()) if ("unit" in aim) return aim.unit;
    return null;
  }

  render(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: Camera,
    fx: Fx,
    army: Army,
    clutter: THREE.Object3D[],
    sky: THREE.Object3D,
    shine: (x: number, z: number, reach: number) => void,
    dt: number,
  ) {
    this.time += dt;
    // Every other frame is enough for something this small.
    this.odd = !this.odd;
    if (this.odd) return;
    const { lens, at } = this;
    for (const { frame, aim } of this.views.values()) {
      const [w, h] = [frame.clientWidth, frame.clientHeight];
      const spot = "unit" in aim ? army.middle(aim.unit) : aim;
      if (w < 2 || !spot) continue;
      lens.aspect = w / h;
      lens.updateProjectionMatrix();
      const close = "unit" in aim && army.pieces !== "counters";
      const were = clutter.map((c) => c.visible);
      const cloudy = sky.visible;
      sky.visible = false;
      if (close) {
        for (const c of clutter) c.visible = false;
        shine(spot.x, spot.z, SHADE);
        const far = CLOSE * army.scale ** 0.8;
        const turn = Math.sin(this.time * 0.12) * DRIFT;
        const flat = Math.cos(LOW) * far;
        lens.position.set(
          spot.x + Math.sin(turn) * flat,
          Math.sin(LOW) * far,
          spot.z + Math.cos(turn) * flat,
        );
      } else {
        const far = Math.min(Math.max(NEAR, camera.distance * SHARE), MOST);
        const { pitch } = camera;
        lens.position.set(spot.x, Math.sin(pitch) * far, spot.z + Math.cos(pitch) * far);
      }
      const ground = army.level(spot.x, spot.z);
      lens.position.y += ground;
      lens.lookAt(at.set(spot.x, ground, spot.z));
      // Dots are sized for the whole screen, and this view is much smaller.
      const zoom = (fx.points.material as THREE.ShaderMaterial).uniforms.zoom;
      const was = zoom?.value;
      if (zoom) zoom.value = was * (h / innerHeight);
      renderer.setViewport(0, 0, w, h);
      renderer.setScissor(0, 0, w, h);
      renderer.setScissorTest(true);
      // The big view draws its own shadows again after this.
      if (close) renderer.shadowMap.needsUpdate = true;
      renderer.render(scene, lens);
      if (close) renderer.shadowMap.needsUpdate = true;
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, innerWidth, innerHeight);
      sky.visible = cloudy;
      clutter.forEach((c, i) => (c.visible = were[i]));
      if (zoom) zoom.value = was;

      const ratio = renderer.getPixelRatio();
      const [pw, ph] = [Math.round(w * ratio), Math.round(h * ratio)];
      if (frame.width !== pw || frame.height !== ph) [frame.width, frame.height] = [pw, ph];
      const from = renderer.domElement;
      frame.getContext("2d")?.drawImage(from, 0, from.height - ph, pw, ph, 0, 0, pw, ph);
    }
  }
}
