// Takes a printed page as a picture, so that it can be put on a sheet of paper that moves.
// The browser draws it once more, from a copy that has its type, its pictures and its styles inside.

/** Room around the page for its torn edge, in pixels. */
export const EDGE = 12;
/** Texels that a picture may have along a side, on phones as well. */
const MOST = 4096;
const files = new Map<string, Promise<string>>();
function inline(url: string) {
  let got = files.get(url);
  if (!got) {
    got = fetch(url)
      .then((r) => r.blob())
      .then(
        (blob) =>
          new Promise<string>((done, fail) => {
            const reader = new FileReader();
            reader.addEventListener("load", () => done(String(reader.result)));
            reader.addEventListener("error", fail);
            reader.readAsDataURL(blob);
          }),
      );
    got.catch(() => files.delete(url));
    files.set(url, got);
  }
  return got;
}

/** Whether a face of a large alphabet, which comes in many files, has any of these letters. */
function holds(range: string, letters: number[]) {
  if (!range) return true;
  return range.split(",").some((part) => {
    const [from, to = from] = part
      .trim()
      .slice(2)
      .split("-")
      .map((x) => Number.parseInt(x, 16));
    return letters.some((c) => c >= from && c <= to);
  });
}
/** All styles, with the type that this page is set in. */
async function styles(page: HTMLElement) {
  const families = new Set<string>();
  for (const e of [page, ...page.querySelectorAll("*")])
    for (const f of getComputedStyle(e).fontFamily.split(",")) families.add(f.trim().replaceAll('"', ""));
  const letters = [...new Set(page.textContent)].map((c) => c.codePointAt(0) ?? 0);
  const rules = [...document.styleSheets].flatMap((s) =>
    [...s.cssRules].map((rule) => ({ rule, base: s.href ?? location.href })),
  );
  const texts = await Promise.all(
    rules.map(async ({ rule, base }) => {
      if (!(rule instanceof CSSFontFaceRule)) return rule.cssText;
      const { style } = rule;
      if (!families.has(style.getPropertyValue("font-family").replaceAll('"', ""))) return "";
      if (!holds(style.getPropertyValue("unicode-range"), letters)) return "";
      const url = /url\("?([^")]+)"?\)/.exec(rule.cssText)?.[1];
      return url
        ? rule.cssText.replace(/src:[^;]+;/, `src: url(${await inline(new URL(url, base).href)});`)
        : "";
    }),
  );
  return texts.join("\n");
}

/** The page as it looks now, `EDGE` larger on every side. */
export async function pressing(page: HTMLElement): Promise<HTMLCanvasElement> {
  const [wide, high] = [page.offsetWidth + EDGE * 2, page.offsetHeight + EDGE * 2];
  const copy = page.cloneNode(true) as HTMLElement;
  for (const e of copy.querySelectorAll(".trial")) e.remove();
  copy.removeAttribute("data-unset");
  const plates = [...page.querySelectorAll("canvas")].filter((c) => !c.closest(".trial"));
  for (const [i, c] of [...copy.querySelectorAll("canvas")].entries()) {
    const image = document.createElement("img");
    image.src = plates[i].toDataURL();
    image.className = c.className;
    const { clientWidth, clientHeight } = plates[i];
    image.style.cssText = `display:block;box-sizing:border-box;width:100%;border:1px solid var(--ink);aspect-ratio:${clientWidth}/${clientHeight}`;
    c.replaceWith(image);
  }
  const css = await styles(page);
  const still = `.newspaper{position:absolute;left:${EDGE}px;top:${EDGE}px;width:${page.offsetWidth}px;margin:0!important;animation:none!important;transform:none!important}.newspaper::before{box-shadow:none!important}`;
  const safe = (css + still).replaceAll("&", "&amp;").replaceAll("<", "&lt;");
  // As wide as the window, because sizes and layouts depend on that.
  const room = Math.max(wide, innerWidth);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${room}" height="${high}"><foreignObject width="100%" height="100%"><style xmlns="http://www.w3.org/1999/xhtml">${safe}</style>${new XMLSerializer().serializeToString(copy)}</foreignObject></svg>`;
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const out = document.createElement("canvas");
  const dense = Math.min(devicePixelRatio, 2, MOST / Math.max(wide, high));
  [out.width, out.height] = [Math.round(wide * dense), Math.round(high * dense)];
  out.getContext("2d")?.drawImage(image, 0, 0, room * dense, high * dense);
  return out;
}
