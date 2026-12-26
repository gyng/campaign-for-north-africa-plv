// Mouse, touch and keys. Orders go through the desk.
import { layersOf } from "../data/layers.ts";
import { chance } from "../ui/odds.ts";
import { MAPS } from "../ui/settings.ts";
import type { World } from "../render/world.ts";
import { shipsAt, shipsId } from "../render/counters.ts";
import { PACES, SPEEDS, type Unit } from "../sim/session.ts";
import type { Desk } from "../ui/desk.ts";
import { worry } from "../ui/worry.ts";
import { type Kind, Pointer } from "./pointer.ts";

const PAN: Record<string, [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};
/** Pixels from the side of the screen where the map moves. */
const EDGE = 4;
const LEFT = 0;
const RIGHT = 2;
/** Pixels before a press counts as a drag. */
const SLIP = 5;
/** A finger is not as steady. */
const WOBBLE = 10;
/** Milliseconds until a finger that stays put does what Shift does with a mouse. */
const HOLD = 450;
type Drag = {
  x: number;
  y: number;
  x0: number;
  y0: number;
  moved: boolean;
  button: number;
  pans: boolean;
  held?: boolean;
};

/** Keys that work while the camera is in hand, besides those that move the map. */
const CAMERA = new Set(["Escape", "Enter", "Space", "Equal", "Minus", "F7", "F8"]);

export class Controls {
  private desk: Desk;
  private world: World;
  private keys = new Set<string>();
  private drag: Drag | null = null;
  /** `seen` is false until the mouse has moved, and when it has left the page. */
  private mouse = { x: 0, y: 0, on: false, seen: false };
  private fingers = new Map<number, { x: number; y: number }>();
  private hovered = "";
  /** Held down, so an order comes after the others. */
  private shift = false;
  private pointer: Pointer;
  private map: HTMLElement;

  constructor(map: HTMLElement, tags: HTMLElement, desk: Desk, world: World) {
    [this.desk, this.world] = [desk, world];
    this.pointer = new Pointer(map);
    this.map = map;
    this.wear();
    for (const el of [map, tags]) {
      el.addEventListener("pointerdown", this.down);
      el.addEventListener("dblclick", (e) => this.alike(e.clientX, e.clientY));
      el.addEventListener("wheel", this.wheel, { passive: false });
      el.addEventListener("contextmenu", (e) => e.preventDefault());
    }
    addEventListener("pointermove", this.move);
    addEventListener("pointerup", this.up);
    addEventListener("pointercancel", (e) => {
      this.fingers.delete(e.pointerId);
      this.drag = null;
      desk.point({ box: null });
    });
    addEventListener("keydown", this.key);
    for (const kind of ["keydown", "keyup", "pointermove"] as const)
      addEventListener(kind, (e) => (this.shift = e.shiftKey));
    addEventListener("keyup", (e) => this.keys.delete(e.code));
    document.documentElement.addEventListener("pointerleave", () => (this.mouse.seen = false));
    addEventListener("blur", () => this.keys.clear());
  }

  private wear() {
    const { pointers } = this.desk.settings;
    if (pointers !== this.pointer.on) this.pointer.wear(pointers);
  }
  private hex(x: number, y: number) {
    const p = this.world.camera.ground(x, y);
    return p ? this.world.grid.at(p.x, p.z) : -1;
  }
  private dump(e: Event) {
    const el = (e.target as HTMLElement).closest?.<HTMLElement>("[data-dump]");
    return el ? Number(el.dataset.dump) : -1;
  }

  private down = (e: PointerEvent) => {
    if (this.desk.menu) return;
    this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // A second finger zooms, so the box that the first one drew goes away.
    if (this.desk.box) this.desk.point({ box: null });
    // A finger moves the map. A mouse draws a box with the left button and moves the map with the others.
    const pans = e.pointerType === "touch" || e.button !== LEFT || this.desk.photo;
    const [x, y] = [e.clientX, e.clientY];
    const drag: Drag = { x, y, x0: x, y0: y, moved: false, button: e.button, pans };
    this.drag = drag;
    if (e.pointerType !== "touch" || this.desk.photo) return;
    setTimeout(() => {
      if (this.drag !== drag || drag.moved || this.fingers.size !== 1) return;
      // From here it draws a box, or adds what it lies on.
      Object.assign(drag, { held: true, pans: false });
      navigator.vibrate?.(12);
    }, HOLD);
  };
  private move = (e: PointerEvent) => {
    const over = e.target as HTMLElement;
    this.mouse = {
      x: e.clientX,
      y: e.clientY,
      on: over === this.map || !!over.closest?.("#labels"),
      seen: e.pointerType === "mouse",
    };
    const finger = this.fingers.get(e.pointerId);
    const other = [...this.fingers].find(([id]) => id !== e.pointerId)?.[1];
    if (finger && other) {
      const was = Math.hypot(finger.x - other.x, finger.y - other.y);
      const now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      this.desk.direct(false);
      if (now > 8) this.world.camera.zoom(was / now, null);
      if (this.drag) this.drag.moved = true;
    }
    if (finger) Object.assign(finger, { x: e.clientX, y: e.clientY });
    const { desk, drag } = this;
    if (!drag || other) return;
    if (
      !drag.moved &&
      Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < (e.pointerType === "touch" ? WOBBLE : SLIP)
    )
      return;
    drag.moved = true;
    if (drag.pans) {
      const { camera } = this.world;
      const [a, b] = [camera.ground(drag.x, drag.y), camera.ground(e.clientX, e.clientY)];
      desk.direct(false);
      if (a && b) camera.pan(a.x - b.x, a.z - b.z);
    } else this.desk.point({ box: { x0: drag.x0, y0: drag.y0, x1: e.clientX, y1: e.clientY } });
    Object.assign(drag, { x: e.clientX, y: e.clientY });
  };
  private up = (e: PointerEvent) => {
    this.fingers.delete(e.pointerId);
    const { drag, desk } = this;
    this.drag = null;
    if (!drag) return;
    if (desk.box) {
      const ids = this.inside(desk.box);
      desk.point({ box: null });
      const more = e.shiftKey || e.ctrlKey || e.metaKey;
      return desk.pickAll(more ? [...new Set([...desk.picked, ...ids])] : ids);
    }
    if (drag.moved || desk.photo) return;
    const { camera, table } = this.world;
    // The lunch lies beside the map, where there is nothing to order.
    const food = drag.button === LEFT && table.touch(camera.through(e.clientX, e.clientY), true);
    if (food) return desk.sound(food);
    const id = this.under(e.clientX, e.clientY);
    const ships = desk.session.squadrons.get(shipsAt(id));
    const there = desk.session.units.get(id);
    if (desk.dropping) {
      const hex = this.hex(e.clientX, e.clientY);
      desk.set({ dropping: false });
      if (drag.button === LEFT && hex >= 0) for (const u of desk.units) desk.session.send("drop", u.id, hex);
      return;
    }
    if (desk.flying) {
      const hex = this.hex(e.clientX, e.clientY);
      if (drag.button !== LEFT || hex < 0) return desk.lift(false);
      this.pointer.splash(e.clientX, e.clientY);
      return desk.fly(hex);
    }
    if (desk.bombing) {
      const town = (e.target as HTMLElement).closest?.<HTMLElement>("[data-town]");
      const hex = town ? desk.session.towns[Number(town.dataset.town)].hex : this.hex(e.clientX, e.clientY);
      if (drag.button !== LEFT || hex < 0) return desk.bomber(false);
      this.pointer.splash(e.clientX, e.clientY);
      return desk.bombard(hex, there && there.side !== desk.session.side ? there : undefined);
    }
    if (desk.aiming) {
      const hex = there && there.side !== desk.session.side ? there.hex : this.hex(e.clientX, e.clientY);
      if (drag.button === LEFT && hex >= 0) this.pointer.splash(e.clientX, e.clientY);
      return drag.button === LEFT && hex >= 0 ? desk.attack(hex, e.shiftKey) : desk.aim(false);
    }
    if (drag.button === RIGHT) {
      const hex =
        ships && ships.side !== desk.session.side
          ? ships.hex
          : there && there.side !== desk.session.side
            ? there.hex
            : this.hex(e.clientX, e.clientY);
      if (hex >= 0 && (desk.units.length || desk.squadron)) this.pointer.splash(e.clientX, e.clientY);
      return hex >= 0 ? desk.move(hex, e.shiftKey) : undefined;
    }
    if (drag.button !== LEFT) return;
    if (ships) return desk.inspect("ships", ships.id);
    if (e.pointerType === "touch" && desk.units.length && this.tap(e, drag, there)) return;
    const dump = this.dump(e);
    if (dump >= 0) return desk.pickDump(dump);
    const town = (e.target as HTMLElement).closest?.<HTMLElement>("[data-town]");
    if (town) return desk.inspect("town", Number(town.dataset.town));
    const flight = (e.target as HTMLElement).closest?.(".flight:not(.foe)");
    if (flight) return desk.open("air");
    const fight = (e.target as HTMLElement).closest?.<HTMLElement>("[data-fight]");
    if (fight) return desk.inspect("fight", Number(fight.dataset.fight));
    if (there && (e.ctrlKey || e.metaKey)) return this.alike(e.clientX, e.clientY);
    if (there) {
      if (drag.held) return desk.pick(id, true);
      if (e.pointerType === "mouse") this.pointer.splash(e.clientX, e.clientY);
      return desk.pick(id, e.shiftKey);
    }
    // With a finger there is no right button, so a tap on open ground is the order.
    if (e.pointerType === "touch" && (desk.units.length || desk.squadron))
      return desk.move(this.hex(e.clientX, e.clientY), drag.held);
    if (this.look(e.clientX, e.clientY)) return;
    if (!e.shiftKey) desk.drop();
  };
  /** A finger while units are picked: there is no right button, so what it touches is where they go. */
  private tap(e: PointerEvent, drag: Drag, there: Unit | undefined) {
    const { desk } = this;
    const { session, units } = desk;
    if (there?.side === session.side) {
      if (drag.held || units.length > 1 || units[0].id !== there.id) return false;
      desk.drop();
      return true;
    }
    const town = (e.target as HTMLElement).closest?.<HTMLElement>("[data-town]");
    const hex = there?.hex ?? (town ? session.catalog.towns[Number(town.dataset.town)].hex : -1);
    if (hex < 0) return false;
    desk.move(hex, drag.held);
    return true;
  }
  /** Opens the card of a fight or a truck column at a point on the screen. */
  private look(px: number, py: number) {
    const { desk } = this;
    const { fight, trucks } = this.beside(px, py);
    if (fight) desk.inspect("fight", fight.hex);
    if (!fight && trucks) desk.inspect("column", trucks.id);
    return !!(fight || trucks);
  }
  /** The fight or the truck column at a point on the screen. */
  private beside(px: number, py: number) {
    const { battles, columns } = this.desk.session;
    const { camera } = this.world;
    const p = camera.ground(px, py);
    if (!p) return {};
    const near = (s: { x: number; z: number }) => Math.hypot(s.x - p.x, s.z - p.z);
    const fight = battles.find((b) => near(b) < Math.max(0.8, camera.distance * 0.02));
    const trucks = columns.find((c) => near(c) < Math.max(0.35, camera.distance * 0.012));
    return { fight, trucks };
  }
  /** The counter at a point on the screen, or else the nearest group of vehicles. */
  private under(px: number, py: number) {
    const { camera, army, counters } = this.world;
    const p = camera.ground(px, py);
    let best = p ? counters.at(p.x, p.z) : -1;
    if (best >= 0) return best;
    let least = Math.max(0.55, camera.distance * 0.016);
    if (p)
      for (const [id, s] of army.units) {
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d < least) [least, best] = [d, id];
      }
    if (p)
      for (const s of this.desk.session.squadrons.values()) {
        const d = Math.hypot(s.x - p.x, s.z - p.z);
        if (d < least) [least, best] = [d, shipsId(s.id)];
      }
    return best;
  }
  /** Picks every unit in view of the same kind as the one at a point on the screen. */
  private alike(px: number, py: number) {
    const { desk } = this;
    const u = desk.session.units.get(this.under(px, py));
    if (!u || desk.menu || (u.side !== desk.session.side && !desk.session.watching)) return;
    const all = this.inside({ x0: 0, y0: 0, x1: innerWidth, y1: innerHeight });
    const same = all.filter((id) => desk.session.units.get(id)?.arm === u.arm);
    desk.pickAll([u.id, ...same.filter((id) => id !== u.id)]);
  }
  private inside(b: { x0: number; y0: number; x1: number; y1: number }) {
    const { camera, counters } = this.world;
    const [left, right] = [Math.min(b.x0, b.x1), Math.max(b.x0, b.x1)];
    const [top, low] = [Math.min(b.y0, b.y1), Math.max(b.y0, b.y1)];
    return this.desk.session.mine
      .filter((u) => {
        const s = counters.placed.get(u.id) ?? u;
        const [x, y] = camera.screen(s.x, 0, s.z);
        return x > left && x < right && y > top && y < low;
      })
      .map((u) => u.id);
  }
  private wheel = (e: WheelEvent) => {
    e.preventDefault();
    if (this.desk.menu) return;
    const { camera } = this.world;
    this.desk.direct(false);
    const by = Math.exp(Math.max(-120, Math.min(120, e.deltaY)) * 0.0016);
    camera.zoom(by, camera.ground(e.clientX, e.clientY));
  };

  private digit(n: number, keep: boolean, more: boolean) {
    const { desk } = this;
    desk.apm.act();
    if (more) {
      desk.groups[n] = [...new Set([...(desk.groups[n] ?? []), ...desk.picked])];
      return desk.touch();
    }
    if (keep) {
      desk.groups[n] = [...desk.picked];
      return desk.touch();
    }
    const group = desk.groups[n]?.filter((id) => desk.session.units.has(id));
    const ids = group?.length
      ? group
      : desk
          .order()
          .slice(n, n + 1)
          .map((u) => u.id);
    const same = ids.length && ids.join() === desk.picked.join();
    const first = desk.session.units.get(ids[0] ?? -1);
    // Pressed twice, it goes there.
    if (same && first) return desk.goTo(first.x, first.z);
    desk.pickAll(ids);
  }
  /** The next unit that stands idle or is in trouble, and after them everyone else. */
  private next(back: boolean) {
    const { desk } = this;
    const { catalog } = desk.session;
    const all = desk.order().filter((u) => !u.delegated);
    const idle = all.filter((u) => u.goal < 0 || worry(u, catalog.states, catalog.brokenAt));
    const list = idle.length ? idle : all;
    const at = list.findIndex((u) => u.id === desk.picked[0]);
    const u = list[(at + (back ? list.length - 1 : 1)) % list.length];
    if (!u) return;
    desk.pick(u.id);
    desk.goTo(u.x, u.z);
  }

  /** Goes to the next fight. */
  private fight() {
    const { desk } = this;
    const all = desk.session.battles.filter((b) => desk.session.sight[b.hex] || b.side === desk.session.side);
    const b = all[this.fights++ % Math.max(all.length, 1)];
    if (b) desk.goTo(b.x, b.z);
  }
  private fights = 0;
  /** Sends off the first battlegroup that a division can spare. */
  private split(u: Unit) {
    const group = [u.canArmour, u.canInfantry, u.canGuns, u.canRecon].findIndex((can) => can > 0);
    if (group >= 0) this.desk.send("detach", u.id, group);
  }

  private key = (e: KeyboardEvent) => {
    const { desk } = this;
    const { session } = desk;
    const u = desk.units[0];
    const at = e.target as HTMLElement;
    // A list or a slider has keys of its own, and a row of choices has a few.
    if (at.closest?.("input, textarea, [role=menu], [role=slider]")) return;
    if (e.code === "Backquote" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) desk.openDev();
      return;
    }
    if (/^(Arrow|Home|End)/.test(e.code) && at.closest?.("[role=radiogroup]")) return;
    // The result page has the keyboard. Escape first leaves a view that hides the names on the map.
    const buttons = ["Tab", "Enter", "Space"].includes(e.code);
    const stays = e.code === "Escape" && !desk.photo && !desk.bare;
    if (session.over && !desk.hood && !desk.paper && (buttons || stays)) return;
    if (desk.hood) {
      if (e.code === "Escape" || e.code === "KeyI") desk.set({ hood: false });
      return;
    }
    if (desk.paper) {
      if (e.code === "Escape" && desk.shelf) desk.set({ shelf: false });
      else if (e.code === "Escape" || e.code === "F7") desk.set({ paper: false });
      if (e.code === "F7") e.preventDefault();
      return;
    }
    if (desk.menu) return;
    if (desk.photo && !PAN[e.code] && !CAMERA.has(e.code)) return;
    if (e.code === "KeyA" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      return desk.pickAll(session.mine.map((v) => v.id));
    }
    const digit = /^Digit([1-9])$/.exec(e.code);
    if (digit) {
      if (e.ctrlKey || e.metaKey) e.preventDefault();
      return this.digit(Number(digit[1]) - 1, e.ctrlKey || e.metaKey, e.shiftKey);
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    // With the classic keys the letters give orders, and only the arrows move the map.
    const { classic } = desk.settings;
    if (PAN[e.code] && !(classic && e.code.startsWith("Key"))) this.keys.add(e.code);
    if (e.repeat) return;
    const faster = (by: number) => {
      const paces = session.link ? SPEEDS : PACES;
      const at = paces.indexOf(session.speed) + by;
      if (paces[at]) session.setSpeed(paces[at]);
    };
    const act: Record<string, () => void> = {
      Space: () => session.setPaused(!session.paused),
      Equal: () => faster(1),
      NumpadAdd: () => faster(1),
      Minus: () => faster(-1),
      NumpadSubtract: () => faster(-1),
      Digit0: () => desk.direct(!desk.directed),
      KeyF: () => desk.set({ supply: !desk.supply }),
      F7: () => !session.demo && desk.set({ paper: true, photo: false }),
      F8: () => desk.set({ photo: !desk.photo }),
      F9: () => desk.set({ bare: !desk.bare }),
      KeyP: () => desk.choose({ map: MAPS[(MAPS.indexOf(desk.settings.map) + 1) % MAPS.length] }),
      KeyZ: () => {
        const all = layersOf(session.hud.airfields > 0);
        desk.set({ layer: all[desk.layer ? all.indexOf(desk.layer) + 1 : 0] ?? null });
      },
      KeyV: () => session.ships && desk.open("ships"),
      KeyB: () => (session.watching ? desk.choose({ film: !desk.settings.film }) : desk.open("air")),
      KeyG: () => desk.headline && desk.goTo(desk.headline.x, desk.headline.z, 24),
      KeyN: () => desk.open("stats"),
      KeyE: () => desk.open("log"),
      KeyI: () => desk.set({ hood: true }),
      Comma: () => desk.open("places"),
      Period: () => (session.watching ? desk.choose({ story: !desk.settings.story }) : desk.open("staff")),
      Slash: () => desk.open("keys"),
      KeyM: () => desk.mute(),
      KeyH: () => desk.each("halt"),
      KeyR: () => desk.each("pace", u?.pace ? 0 : 1),
      KeyT: () => (e.shiftKey ? desk.other() : desk.helper?.set(!desk.helper.on)),
      KeyX: () => desk.aim(!desk.aiming && desk.units.length > 0),
      KeyQ: () => desk.each("stance", 0),
      KeyY: () => desk.each("stance", 1),
      KeyU: () => desk.each("stance", 2),
      KeyK: () => u && this.split(u),
      F1: () => this.next(e.shiftKey),
      F2: () =>
        desk.pickAll(
          e.shiftKey
            ? this.inside({ x0: 0, y0: 0, x1: innerWidth, y1: innerHeight })
            : session.mine.map((v) => v.id),
        ),
      F3: () => this.fight(),
      F4: () => desk.open("calendar"),
      Enter: () => desk.talk(),
      KeyO: () => u && desk.send("found", u.id),
      KeyL: () => u && session.theatre.leader && session.side === 0 && desk.send("lead", u.id),
      KeyJ: () => desk.rejoin(),
      KeyC: () => {
        const at = session.units.get(desk.picked[0] ?? -1);
        if (at) desk.goTo(at.x, at.z);
      },
      ...(desk.photo && { Enter: () => void desk.shoot() }),
      Tab: () => this.next(e.shiftKey),
      Escape: () => {
        if (desk.photo) desk.set({ photo: false });
        else if (desk.bare) desk.set({ bare: false });
        else if (desk.dropping) desk.set({ dropping: false });
        else if (desk.aiming) desk.aim(false);
        else if (desk.flying) desk.lift(false);
        else if (desk.bombing) desk.bomber(false);
        else if (desk.panel) desk.set({ panel: null });
        else if (desk.picked.length || desk.dump !== null || desk.look) desk.drop();
        else desk.openMenu();
      },
    };
    const orders: Record<string, () => void> = {
      KeyA: () => desk.aim(),
      KeyS: () => desk.each("halt"),
      KeyD: () => desk.each("stance", 0),
    };
    const run = (classic && orders[e.code]) || act[e.code];
    if (!run) return;
    // Space on a button would press it as well.
    e.preventDefault();
    run();
  };

  /** What a click here would do, for the pointer to show. */
  private meant(foe?: Unit): Kind {
    const { desk, mouse, drag } = this;
    document.documentElement.dataset.drag = !drag?.moved ? "" : drag.pans ? "grab" : "box";
    if (drag?.moved) return drag.pans ? "grab" : "box";
    if (!mouse.on || !mouse.seen || desk.menu) return "arrow";
    const food = this.world.table.touch(this.world.camera.through(mouse.x, mouse.y), false);
    if (food) return food === "pasta" ? "fork" : "stir";
    const [unit] = desk.units;
    if (desk.flying) return "move";
    if (desk.bombing) return "attack";
    if (foe || desk.aiming) {
      const tone = desk.hover?.odds && chance(desk.hover.odds.total)[1];
      return tone === "good" ? "strong" : tone === "bad" ? "risky" : "attack";
    }
    const id = this.under(mouse.x, mouse.y);
    if (shipsAt(id) >= 0)
      return desk.session.squadrons.get(shipsAt(id))?.side === desk.session.side ? "select" : "look";
    const over = desk.session.units.get(id);
    if (over) return over.side === desk.session.side ? "select" : "look";
    const { fight, trucks } = this.beside(mouse.x, mouse.y);
    if (fight || trucks) return "look";
    if (!unit || !desk.hover) return "arrow";
    const { plan } = desk.hover;
    if (!plan) return "no";
    if (this.shift) return "queue";
    return plan.effort > unit.allowance - unit.effort ? "far" : "move";
  }

  /** Moves the camera and works out what the pointer is over. */
  update(dt: number) {
    const { desk, world, mouse } = this;
    let [dx, dz] = [0, 0];
    for (const k of this.keys) {
      dx += PAN[k][0];
      dz += PAN[k][1];
    }
    if (desk.settings.edge && this.mouse.seen && !desk.menu && !this.drag) {
      dx += mouse.x < EDGE ? -1 : mouse.x > innerWidth - EDGE ? 1 : 0;
      dz += mouse.y < EDGE ? -1 : mouse.y > innerHeight - EDGE ? 1 : 0;
    }
    if (dx || dz) {
      desk.direct(false);
      const pace = world.camera.distance * 0.85 * dt;
      world.camera.pan(dx * pace, dz * pace);
    }
    const unit = desk.units[0];
    const looking = mouse.on && unit && !this.drag?.moved && !desk.menu;
    const over = looking ? desk.session.units.get(this.under(mouse.x, mouse.y)) : undefined;
    const foe = over && over.side !== desk.session.side ? over : undefined;
    const hex = !looking ? -1 : foe ? foe.hex : this.hex(mouse.x, mouse.y);
    this.wear();
    this.pointer.show(this.meant(foe));
    const key = hex < 0 ? "" : `${hex}:${unit.id}:${unit.hex}:${Math.floor(desk.session.hud.tick / 10)}`;
    if (key === this.hovered) {
      if (desk.hover) Object.assign(desk.hover, { px: mouse.x, py: mouse.y });
      return;
    }
    this.hovered = key;
    if (hex < 0) return desk.point({ hover: null });
    const { core } = desk.session;
    const [x, z] = world.grid.centre(hex);
    const [plan, odds] = [core.plan(unit.id, hex), core.odds(unit.id, hex)];
    desk.point({ hover: { hex, x, z, px: mouse.x, py: mouse.y, plan, odds } });
  }
}
