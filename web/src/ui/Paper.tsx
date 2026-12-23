// The newspaper of the week, set as the papers of that side were: narrow columns between rules, filled to the foot.
// Its pictures come from the war itself: the player's own first, then the press's.
import { ChevronLeft, ChevronRight, Languages, X } from "lucide-react";
import { Fragment, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { adverts } from "../data/adverts.ts";
import type { Entry } from "../data/log.ts";
import {
  capital,
  type Issue,
  type Story,
  type Style,
  ENGLISH,
  fetchNews,
  front,
  issue,
  latest,
  masthead,
  pressOf,
  sidesOf,
} from "../data/paper.ts";
import { smalls } from "../data/goods.ts";
import { LANG, type Notice, dateline, fixed, notices } from "../data/tongues.ts";
import { Advert, InEnglish, Say, SmallPrint } from "./Advert.tsx";
import type { Press } from "../lang/press/press.ts";
import { DULL, type Print } from "./album.ts";
import { useDesk } from "./desk.ts";
import { Icon } from "./kit.tsx";
import { PRESSED } from "./settings.ts";
import { newsmap } from "./newsmap.ts";
import { Wiki } from "./Wiki.tsx";

/** Hexes between a story and a picture that still shows it. */
const CLOSE = 6;
/** The map's height as a part of its width. */
const TALL = 0.86;

/** What may stand at the head of a group of columns, as wide as the group. */
type Block = "name" | "lead" | "picture" | "map" | "feature" | "strip";
type Group = { span: number; top: Block[] };
/** Each is after front pages of its country. `banner`: the main headline runs over the whole page. */
const PLANS: Record<Style, { banner: boolean; groups: Group[] }> = {
  british: {
    banner: false,
    groups: [
      { span: 3, top: ["lead", "picture"] },
      { span: 2, top: ["feature"] },
      { span: 2, top: ["map"] },
    ],
  },
  american: {
    banner: true,
    groups: [
      { span: 1, top: ["lead"] },
      { span: 2, top: ["map"] },
      { span: 2, top: ["feature", "picture"] },
    ],
  },
  italian: {
    banner: true,
    groups: [
      { span: 2, top: ["lead"] },
      { span: 2, top: ["feature"] },
      { span: 3, top: ["map", "picture"] },
    ],
  },
  german: {
    banner: true,
    groups: [
      { span: 2, top: ["map"] },
      { span: 3, top: ["lead", "picture"] },
      { span: 1, top: [] },
    ],
  },
  soviet: {
    banner: false,
    groups: [
      { span: 2, top: ["name", "feature"] },
      { span: 2, top: ["lead", "map"] },
      { span: 2, top: ["picture"] },
    ],
  },
  japanese: {
    banner: false,
    groups: [
      { span: 3, top: ["picture", "map"] },
      { span: 1, top: ["strip"] },
      { span: 2, top: ["lead"] },
      { span: 1, top: ["name"] },
    ],
  },
  chinese: {
    banner: false,
    groups: [
      { span: 2, top: ["map"] },
      { span: 3, top: ["lead", "picture"] },
      { span: 1, top: ["strip"] },
      { span: 1, top: ["name"] },
    ],
  },
};
const COLUMNS = (style: Style) => PLANS[style].groups.reduce((n, g) => n + g.span, 0);
/** How much of a foreign paper is in its own language. */
const TONGUES = ["News in English", "All in its own language", "All in English"];
/** What the vertical strip says: "Headquarters announces", and "telegram from the front". */
const STRIPS: Partial<Record<Style, string>> = { japanese: "大本營發表", chinese: "前線電訊" };

/** The large picture and a small one, which shows something else or the same from elsewhere. */
function picturesFor(prints: Print[], page: Issue, weekOf: (p: Print) => number): [Print?, Print?] {
  const week = prints.filter((p) => weekOf(p) === page.number);
  const entry = page.lead?.entry;
  const near = (p: Print) => !!entry && Math.hypot(p.x - entry.x, p.z - entry.z) < CLOSE;
  // A town is best seen from the air, and a fight from among the men. A picture with nothing in it helps nobody.
  const best = entry?.type === "town" ? "air" : "close";
  const worth = (p: Print) => p.detail * (p.view === best ? 1.4 : 1);
  const press = week.filter((p) => !p.own).toSorted((a, b) => worth(b) - worth(a));
  // One week in four the map at headquarters leads, and in another it is the small picture.
  const [maps, scenes] = [press.filter((p) => p.view === "map"), press.filter((p) => p.view !== "map")];
  const first =
    week.findLast((p) => p.own) ??
    (page.number % 4 === 2 ? [...maps, ...scenes] : [...scenes, ...maps]).find(near);
  const order = page.number % 4 === 0 ? [...maps, ...scenes] : scenes;
  const second = order.find((p) => p !== first && p.view !== first?.view && p.detail > DULL);
  return [first, second];
}

/** Dots to a picture's width, and the angle of the screen that makes them. */
const [DOTS, ANGLE] = [170, Math.PI / 4];
/** A picture as a newspaper prints it: only black ink, in larger and smaller dots. */
function Halftone({ src, alt }: { src: string; alt: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const image = new Image();
    image.addEventListener("load", () => {
      const out = canvas.current;
      const pen = out?.getContext("2d", { willReadFrequently: true });
      if (!out || !pen) return;
      [out.width, out.height] = [1200, 700];
      const scale = Math.max(out.width / image.width, out.height / image.height);
      const [w, h] = [image.width * scale, image.height * scale];
      pen.drawImage(image, (out.width - w) / 2, (out.height - h) / 2, w, h);
      const page = pen.getImageData(0, 0, out.width, out.height);
      const { data } = page;
      const turn = (Math.PI * 2 * DOTS) / out.width / Math.SQRT2;
      const [c, s] = [Math.cos(ANGLE) * turn, Math.sin(ANGLE) * turn];
      const lightOf = (i: number) => (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
      // Dust and dusk make dull pictures, so the darkest and lightest parts are drawn apart.
      const some = Array.from({ length: 4000 }, (_, n) => lightOf(n * 4 * 210)).toSorted((a, b) => a - b);
      const [dark, bright] = [some[80], Math.max(some[3920], some[80] + 0.12)];
      for (let i = 0, y = 0; y < out.height; y++)
        for (let x = 0; x < out.width; x++, i += 4) {
          const light = (lightOf(i) - dark) / (bright - dark);
          const tone = Math.min(Math.max(light, 0.03), 0.95);
          const screen = (Math.cos(x * c - y * s) + Math.cos(x * s + y * c)) / 4 + 0.5;
          data[i] = data[i + 1] = data[i + 2] = 26;
          data[i + 3] = Math.min(Math.max((1 - tone - screen) * 4 + 0.5, 0), 1) * 225;
        }
      pen.putImageData(page, 0, 0);
    });
    image.src = src;
  }, [src]);
  return <canvas ref={canvas} className="photo" role="img" aria-label={alt} />;
}
function FrontMap({
  at,
  name,
  text,
  press,
}: {
  at: { x: number; z: number };
  name: string;
  text: string;
  press: Press;
}) {
  const { session } = useDesk();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { x, z } = at;
  useEffect(() => {
    const draw = () => canvas.current && newsmap(canvas.current, session, { x, z }, TALL, press.town);
    // The names need their face.
    void document.fonts.load('600 25px "Jost"', press.town(name)).then(draw, draw);
  }, [session, x, z, name, press]);
  return (
    <figure>
      <canvas ref={canvas} className="map" role="img" aria-label={`Map of the front near ${name}`} />
      <figcaption>{text}</figcaption>
    </figure>
  );
}

function Picture({ print, press }: { print: Print; press: Press }) {
  const { own, view, who, where, url } = print;
  const by = own ? "reader" : view === "air" || view === "map" ? view : "ground";
  const caption = capital(press.photo(press.town(where), by, who && press.unit(who)));
  return (
    <figure>
      <Halftone src={url} alt={caption} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

type Go = (e: Entry) => void;
function Head({ story: { entry, head }, go }: { story: Story; go: Go }) {
  return entry?.at ? <button onClick={() => go(entry)}>{head}</button> : head;
}
const Body = ({ story }: { story: Story }) => (
  <p>
    <b>{story.line}</b> <span title={story.plain}>{story.text}</span> <Wiki page={story.page} />
  </p>
);

/** Puts pieces in columns, the tallest first, each where most room is left. Within a column their order stays. */
function pack(heights: number[], tops: number[]) {
  const foot = [...tops];
  const columns: number[][] = tops.map(() => []);
  const order = heights.map((_, i) => i).toSorted((a, b) => heights[b] - heights[a]);
  for (const i of order) {
    const c = foot.indexOf(Math.min(...foot));
    columns[c].push(i);
    foot[c] += heights[i];
  }
  // Then the longest and the shortest column exchange a piece, or one gives one away, while that evens them out.
  for (let turn = 0; turn < 60; turn++) {
    const [long, short] = [foot.indexOf(Math.max(...foot)), foot.indexOf(Math.min(...foot))];
    const gap = foot[long] - foot[short];
    let best: [gain: number, give: number, take: number] = [0, -1, -1];
    for (const give of columns[long])
      for (const take of [...columns[short], -1]) {
        const move = heights[give] - (heights[take] ?? 0);
        const gain = gap - Math.abs(gap - 2 * move);
        if (move > 0 && gain > best[0]) best = [gain, give, take];
      }
    const [gain, give, take] = best;
    if (gain < 2) break;
    columns[long] = [...columns[long].filter((i) => i !== give), ...(take < 0 ? [] : [take])];
    columns[short] = [...columns[short].filter((i) => i !== take), give];
    const move = heights[give] - (heights[take] ?? 0);
    foot[long] -= move;
    foot[short] += move;
  }
  return columns.map((c) => c.toSorted((a, b) => a - b));
}

/** Everything under the name. Each piece is measured in a hidden column, and then packed. */
function Columns({
  style,
  press,
  blocks,
  pieces,
}: {
  style: Style;
  /** Another language has other lengths. */
  press: Press;
  blocks: (b: Block) => ReactNode;
  pieces: ReactNode[];
}) {
  const { groups } = PLANS[style];
  const sheet = useRef<HTMLDivElement>(null);
  const [columns, set] = useState<number[][]>([]);
  useLayoutEffect(() => {
    const measure = () => {
      const { current } = sheet;
      if (!current) return;
      const heights = [...current.querySelectorAll<HTMLElement>(".trial > *")].map((e) => e.offsetHeight);
      const tops = [...current.querySelectorAll<HTMLElement>(".top")].flatMap((e, i) =>
        Array.from({ length: groups[i].span }, () => e.offsetHeight),
      );
      const next = pack(heights, tops);
      set((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    measure();
    void document.fonts.ready.then(measure);
    // The tops change when a picture arrives.
    const watch = new ResizeObserver(measure);
    for (const e of sheet.current?.querySelectorAll(".top, .trial") ?? []) watch.observe(e);
    return () => watch.disconnect();
  }, [groups, pieces.length, press]);
  let c = 0;
  return (
    <div className="columns" ref={sheet} style={{ "--n": COLUMNS(style) } as React.CSSProperties}>
      <div className="trial" aria-hidden inert>
        {pieces.map((p, i) => (
          // oxlint-disable-next-line react/no-array-index-key
          <div key={i}>{p}</div>
        ))}
      </div>
      {groups.map((g, i) => {
        const from = c;
        c += g.span;
        return (
          // oxlint-disable-next-line react/no-array-index-key
          <div className="group" key={i} style={{ "--span": g.span } as React.CSSProperties}>
            <div className="top">
              {g.top.map((b) => (
                <Fragment key={b}>{blocks(b)}</Fragment>
              ))}
            </div>
            {columns.slice(from, c).map((list, j) => (
              // oxlint-disable-next-line react/no-array-index-key
              <div className="column" key={j}>
                {list.map((n) => (
                  <div key={n}>{pieces[n]}</div>
                ))}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export function Paper() {
  const desk = useDesk();
  const { session, album } = desk;
  const newest = latest(session);
  const head = masthead(session);
  const { style } = head;
  const { pressed } = desk.settings;
  const english = pressed === "english";
  const foreign = !LANG[style].startsWith("en");
  const [press, typeset] = useState(ENGLISH);
  const [ready, arrive] = useState(false);
  useEffect(() => {
    const own = pressed === "own" ? pressOf(style) : Promise.resolve(ENGLISH);
    void Promise.all([own.then(typeset), fetchNews()]).finally(() => arrive(true));
  }, [style, pressed]);
  const [at, turn] = useState(() =>
    front(
      session,
      desk.log.entries,
      album.prints.some((p) => p.own && desk.issueOf(p) === newest),
    ),
  );
  const page = useMemo(
    () => issue(session, desk.log.entries, at, press),
    // The log only grows, and the week in hand ends with the stage.
    // oxlint-disable-next-line react/exhaustive-deps
    [session, at, desk.log.entries.length, newest, ready, press],
  );
  const { lead } = page;
  const [print, small] = picturesFor(album.prints, page, desk.issueOf);
  // After a reload there are no pictures, so the photographer goes back to the place.
  useEffect(() => {
    if (!print && lead?.entry?.at) void desk.cover(lead.entry);
  }, [desk, print, lead]);
  useEffect(() => desk.readPaper(newest), [desk, newest]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.code === "ArrowLeft") turn((n) => Math.max(n - 1, 0));
      if (e.code === "ArrowRight") turn((n) => Math.min(n + 1, newest));
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [newest]);
  const go = (entry: Entry) => {
    desk.set({ paper: false });
    desk.goTo(entry.x, entry.z, 24);
  };
  const { banner } = PLANS[style];
  const own = fixed(style);
  const day = dateline(style, new Date(Date.parse(session.scene.from) + page.days[1] * 86400000));
  const [ear, other, ...little] = notices(style, at);
  // They answer to the war as it stands, but do not change while the page is read.
  // oxlint-disable-next-line react/exhaustive-deps
  const ads = useMemo(() => adverts(session, style, at, press), [session, style, at, press]);
  const Ear = ({ of: [title, text] }: { of: Notice }) => (
    <div className="ear">
      <strong>
        <Say>{title}</Say>
      </strong>
      <Say>{text}</Say>
    </div>
  );
  const name = (
    <header>
      <Ear of={ear} />
      <div className="nameplate">
        <p className="motto">
          <Say>{head.motto}</Say>
        </p>
        <h1>{head.name}</h1>
        {head.english && <p className="english">{head.english}</p>}
      </div>
      <Ear of={other} />
      <p className="line">
        <span>
          <Say>{own.number(at + 1)}</Say>
          {page.early && ` (${press.early})`}
        </span>
        <span>
          <Say>{day}</Say>
        </span>
        <span>
          <Say>{head.price}</Say>
        </span>
      </p>
    </header>
  );
  // The second story is a feature over two columns. Its headline also stands under the main one.
  const [feature, ...rest] = page.stories;
  const headline = lead && (
    <div className="headline">
      <p className="over">
        <Say>{lead.entry ? head.over : own.abroad}</Say>
      </p>
      <h2>
        <Head story={lead} go={go} />
      </h2>
      {/* Smaller headlines under the large one, as was the custom. */}
      <p className="decks">
        {page.stories.slice(0, 2).map((s) => (
          <span key={s.key}>{s.head}</span>
        ))}
      </p>
    </div>
  );
  const middle =
    lead?.entry ?? page.stories.find((s) => s.entry)?.entry ?? session.mine[0] ?? session.towns[0];
  const near = desk.placeName(middle);
  const blocks = (b: Block) => {
    if (b === "name") return name;
    if (b === "strip") return <p className="strip">{STRIPS[style]}</p>;
    if (b === "map")
      return <FrontMap at={middle} name={near} text={press.map(press.town(near))} press={press} />;
    if (b === "lead")
      return (
        lead && (
          <section className="lead">
            {!banner && headline}
            <Body story={lead} />
          </section>
        )
      );
    if (b === "feature")
      return (
        feature && (
          <section className="feature">
            <h3>
              <Head story={feature} go={go} />
            </h3>
            <Body story={feature} />
          </section>
        )
      );
    return print && <Picture print={print} press={press} />;
  };
  const used = PLANS[style].groups.some((g) => g.top.includes("feature"));
  const pieces = [
    ...(used ? rest : page.stories).map((s, i) => (
      <article key={s.key} data-face={i % 4}>
        <h3>
          <Head story={s} go={go} />
        </h3>
        <Body story={s} />
      </article>
    )),
    ...(small ? [<Picture key="small" print={small} press={press} />] : []),
    <article key="sums" data-face={0}>
      <h3>
        <Say>{own.figures}</Say>
      </h3>
      <dl>
        {page.sums.map(([what, n]) => (
          <div key={what}>
            <dt>{what}</dt>
            <dd>{n}</dd>
          </div>
        ))}
      </dl>
    </article>,
    <article key="sky" data-face={1}>
      <h3>
        <Say>{own.weather}</Say>
      </h3>
      <p>{page.weather}</p>
    </article>,
    ...page.briefs.map((b) => (
      <article key={b} data-face={5}>
        <p>{b}</p>
      </article>
    )),
    ...page.history.map((h) => (
      <article key={h.text} data-face={2}>
        <h3>
          <Say>{own.history}</Say>
        </h3>
        <p>
          <span title={h.plain}>{h.text}</span> <Wiki page={h.page} />
        </p>
      </article>
    )),
    ...ads.map((ad) => <Advert key={String(ad.firm)} ad={ad} />),
    <SmallPrint key="lines" title={own.small} lines={smalls(style, at)} />,
    ...little.map(([title, text]) => (
      <div className="notice" key={String(title)}>
        <strong>
          <Say>{title}</Say>
        </strong>
        <Say>{text}</Say>
      </div>
    )),
  ];
  const inside = PLANS[style].groups.some((g) => g.top.includes("name"));
  return (
    <InEnglish value={english}>
      <div className="newsroom" role="dialog" aria-label="Newspaper">
        <nav>
          <Icon name="Last week" keys="←" onClick={() => turn(Math.max(at - 1, 0))}>
            <ChevronLeft />
          </Icon>
          <Icon name="Next week" keys="→" onClick={() => turn(Math.min(at + 1, newest))}>
            <ChevronRight />
          </Icon>
          {foreign && (
            <Icon
              name={TONGUES[PRESSED.indexOf(pressed)]}
              about="Click for the next choice."
              onClick={() =>
                desk.choose({ pressed: PRESSED[(PRESSED.indexOf(pressed) + 1) % PRESSED.length] })
              }
            >
              <Languages />
            </Icon>
          )}
          <Icon name="Close" keys="Esc" onClick={() => desk.set({ paper: false })}>
            <X />
          </Icon>
        </nav>
        <main
          className="newspaper"
          data-style={style}
          data-english={english || undefined}
          data-press={press === ENGLISH ? "en" : LANG[style].slice(0, 2)}
          lang={press === ENGLISH ? "en" : LANG[style]}
          key={at}
        >
          <div className="through" aria-hidden>
            {page.stories.map((s) => s.text).join(" ")}
          </div>
          {!inside && name}
          {banner && headline}
          <Columns style={style} press={press} blocks={blocks} pieces={pieces} />
          <footer>
            <Say>{own.censor}</Say> {press === ENGLISH && `News of ${sidesOf(session)}. `}
            {press.foot}
          </footer>
        </main>
      </div>
    </InEnglish>
  );
}
