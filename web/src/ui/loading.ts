import { brush } from "./brush.ts";

// The page that shows before the map does. It is plain HTML in index.html, so it is there at once.
const el = document.getElementById("loading") as HTMLElement;
const [bar, text] = [el.querySelector("i") as HTMLElement, el.querySelector("p") as HTMLElement];

brush(el.querySelector("canvas") as HTMLCanvasElement);

/** Says what comes next, and waits until that is on the screen. */
export function loading(share: number, what: string) {
  bar.style.transform = `scaleX(${share})`;
  text.textContent = what;
  // Hidden pages draw no frames, so it does not wait for one.
  return new Promise((go) => setTimeout(go, 30));
}
let gone = 0;
export function loaded() {
  el.classList.add("gone");
  gone = window.setTimeout(() => el.remove(), 700);
}
/** Puts the page back in front of the map. */
export function cover() {
  clearTimeout(gone);
  el.classList.remove("gone");
  document.body.append(el);
}
/** The game cannot start. Says why, and stays. */
export function stuck(why: string, e: unknown) {
  el.classList.add("stuck");
  text.textContent = why;
  const small = Object.assign(document.createElement("small"), { textContent: String(e) });
  text.append(small);
}
