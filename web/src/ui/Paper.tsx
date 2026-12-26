// The newspaper of the week, set as the papers of that side were: narrow columns between rules, filled to the foot.
// Its pictures come from the war itself: the player's own first, then the press's.
import { ChevronLeft, ChevronRight, Languages, LayoutGrid, X, ZoomIn, ZoomOut } from "lucide-react";
import {
  Fragment,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { adverts } from "../data/adverts.ts";
import type { Entry } from "../data/log.ts";
import {
  capital,
  mapWeek,
  type Issue,
  type Story,
  type Style,
  ENGLISH,
  fetchNews,
  front,
  issue,
  latest,
  mapLine,
  masthead,
  pressOf,
  sidesOf,
  weekOf,
} from "../data/paper.ts";
import { smalls } from "../data/goods.ts";
import { type Words, LANG, type Notice, dateline, fixed, notices } from "../data/tongues.ts";
import { isWild, wildNotices } from "../data/wild.ts";
import { period } from "../data/words.ts";
import { Advert, InEnglish, Say, SmallPrint } from "./Advert.tsx";
import type { Press } from "../lang/press/press.ts";
import { DULL, type Print } from "./album.ts";
import { useDesk } from "./desk.ts";
import { useDialog } from "./dialog.ts";
import { Icon } from "./kit.tsx";
import { PRESSED } from "./settings.ts";
import { newsmap } from "./newsmap.ts";
import { Gloss } from "./Gloss.tsx";
import { useFlight } from "./useFlight.ts";
import { useSheet } from "./Sheet.tsx";
import { Shelf } from "./Shelf.tsx";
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
const TONGUES = ["All in its own language", "News in English", "All in English"];
/** What the vertical strip says: "Headquarters announces", and "telegram from the front". */
const STRIPS: Partial<Record<Style, string>> = { japanese: "大本營發表", chinese: "前線電訊" };

/** The large picture and a small one, which shows something else or the same from elsewhere. */
export function picturesFor(prints: Print[], page: Issue, weekOf: (p: Print) => number): [Print?, Print?] {
  const week = prints.filter((p) => weekOf(p) === page.number);
  const entry = page.lead?.entry;
  const near = (p: Print) => !!entry && Math.hypot(p.x - entry.x, p.z - entry.z) < CLOSE;
  // A town is best seen from the air, and a fight from among the men. A picture with nothing in it helps nobody.
  const best = entry?.type === "town" ? "air" : "close";
  const worth = (p: Print) => p.detail * (p.view === best ? 1.4 : 1);
  const press = week.filter((p) => !p.own).toSorted((a, b) => worth(b) - worth(a));
  const [maps, scenes] = [press.filter((p) => p.view === "map"), press.filter((p) => p.view !== "map")];
  const first =
    week.findLast((p) => p.own) ??
    (mapWeek(page.number) === "large" ? [...maps, ...scenes] : [...scenes, ...maps]).find(near);
  const order = mapWeek(page.number) === "small" ? [...maps, ...scenes] : scenes;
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
  const { session, chart } = useDesk();
  const canvas = useRef<HTMLCanvasElement>(null);
  const { x, z } = at;
  useEffect(() => {
    const draw = () =>
      canvas.current && chart && newsmap(canvas.current, session, chart, { x, z }, TALL, press.town);
    // The names need their face.
    void document.fonts.load('600 25px "Jost"', press.town(name)).then(draw, draw);
  }, [session, chart, x, z, name, press]);
  return (
    <figure>
      <canvas ref={canvas} className="map" role="img" aria-label={`Map of the front near ${name}`} />
      <figcaption data-plain={press === ENGLISH ? undefined : ENGLISH.map(name)}>{text}</figcaption>
    </figure>
  );
}

/** Pixels that an arrow key moves a large page. */
const PAN = 90;

/** Its place is kept from the start, so nothing on the page moves when it comes. `none` is what stands there without one. */
function Picture({ print, press, none }: { print?: Print; press: Press; none?: Words }) {
  if (!print)
    return (
      <figure>
        <div className="photo none">{none && <Say>{none}</Say>}</div>
        <figcaption />
      </figure>
    );
  const { own, view, who, where, url } = print;
  const by = own ? "reader" : view === "air" || view === "map" ? view : "ground";
  const caption = capital(press.photo(press.town(where), by, who && press.unit(who)));
  return (
    <figure>
      <Halftone src={url} alt={caption} />
      <figcaption data-plain={press === ENGLISH ? undefined : capital(ENGLISH.photo(where, by, who))}>
        {caption}
      </figcaption>
    </figure>
  );
}

type Go = (e: Entry) => void;
function Head({ story: { entry, head, plain }, go }: { story: Story; go: Go }) {
  // In a foreign paper a click, which `Gloss` hears, shows the English, and the way to the map is there.
  if (plain) return <button aria-haspopup="true">{head}</button>;
  return entry?.at ? <button onClick={() => go(entry)}>{head}</button> : head;
}
/** For `Gloss`. */
const inEnglish = ({ plain, entry }: Story) => ({
  "data-plain": plain,
  "data-entry": entry?.at ? entry.id : undefined,
});
const Body = ({ story }: { story: Story }) => (
  <p>
    <b>{story.line}</b> {story.text} <Wiki page={story.page} />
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
  const [previous, following] =
    period() === "day" ? ["The day before", "The day after"] : [`Last ${period()}`, `Next ${period()}`];
  const { pressed } = desk.settings;
  const english = pressed === "english";
  const foreign = !LANG[style].startsWith("en");
  const [press, typeset] = useState(ENGLISH);
  const [ready, arrive] = useState(false);
  /** The words and the type are here, so the page can be seen without anything on it moving. */
  const [set, show] = useState(false);
  useEffect(() => {
    const own = pressed === "own" ? pressOf(style) : Promise.resolve(ENGLISH);
    void Promise.all([own.then(typeset), fetchNews()]).finally(() => arrive(true));
  }, [style, pressed]);
  useEffect(() => {
    if (!ready) return;
    const slow = setTimeout(show, 1500, true);
    void document.fonts.ready.then(() => show(true));
    return () => clearTimeout(slow);
  }, [ready]);
  const [at, turn] = useState(() =>
    front(
      session,
      desk.log.entries,
      album.prints.some((p) => p.own && desk.issueOf(p) === newest),
    ),
  );
  // The war goes on behind the paper, but what is printed is printed until the page is turned.
  // oxlint-disable-next-line react/exhaustive-deps
  const entries = useMemo(() => [...desk.log.entries], [desk, at]);
  const page = useMemo(
    () => issue(session, entries, at, press),
    // `ready` brings the news from abroad.
    // oxlint-disable-next-line react/exhaustive-deps
    [session, entries, at, ready, press],
  );
  // The figures and the weather in English.
  const plain = useMemo(
    () => (press === ENGLISH ? null : issue(session, entries, at)),
    // oxlint-disable-next-line react/exhaustive-deps
    [session, entries, at, ready, press],
  );
  const { lead } = page;
  // A picture that is printed stays, though a better one may come in while the page is being read.
  const printed = useRef<{ at: number; prints: [Print?, Print?] }>({ at, prints: [] });
  const [large, second] = picturesFor(album.prints, page, desk.issueOf);
  const before = (printed.current.at === at ? printed.current.prints : []).map((p) =>
    p && album.prints.includes(p) ? p : undefined,
  );
  const print = before[0] ?? large;
  const small = [before[1], second, large].find((p) => p && p !== print);
  printed.current = { at, prints: [print, small] };
  const event = lead?.entry;
  /** Photographers who are still out. */
  const [out, sent] = useState(0);
  const none = out || !album.ready ? undefined : fixed(style).withheld;
  // After a reload there are no pictures, so the photographer goes back to the place.
  useEffect(() => {
    if (print || !event?.at || !album.ready) return;
    sent((n) => n + 1);
    void desk.cover(event).finally(() => sent((n) => n - 1));
  }, [desk, print, event, album.ready]);
  useEffect(() => desk.readPaper(newest), [desk, newest]);
  const room = useRef<HTMLDivElement>(null);
  useDialog(room);
  const { shelf } = desk;
  const { landed, leave } = useFlight(
    room,
    set,
    `${at} ${shelf} ${pressed} ${press === ENGLISH}`,
    `${print?.id} ${small?.id}`,
  );
  const leaf = useCallback(
    (by: number) => {
      const to = Math.min(Math.max(at + by, 0), newest);
      if (to === at) return;
      leave(to > at ? "next" : "last");
      turn(to);
    },
    [at, newest, leave],
  );
  // It is heard when it opens and closes, at another issue, and when the front pages are laid out.
  const heard = useRef("");
  useEffect(() => {
    const now = `${at} ${shelf}`;
    if (heard.current && heard.current !== now) desk.sound("leaf");
    heard.current = now;
  }, [desk, at, shelf]);
  useEffect(() => {
    desk.sound("unfold");
    return () => desk.sound("fold");
  }, [desk]);
  const { size, most, step, zoom, wrap } = useSheet(room, `${at} ${shelf}`, leaf);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      // The shelf has keys of its own.
      if (desk.shelf || e.ctrlKey || e.metaKey || e.altKey) return;
      // A large page is moved with the arrows, and a long one is read upwards.
      const whole = size === 1;
      const pan = (left: number, top: number) => room.current?.scrollBy({ left, top });
      const does: Record<string, (() => void) | false> = {
        ArrowDown: !whole && (() => pan(0, PAN)),
        ArrowUp: !whole ? () => pan(0, -PAN) : !room.current?.scrollTop && (() => desk.set({ shelf: true })),
        ArrowLeft: () => (whole ? leaf(-1) : pan(-PAN, 0)),
        ArrowRight: () => (whole ? leaf(1) : pan(PAN, 0)),
        Home: () => leaf(-newest),
        End: () => leaf(newest),
        "+": () => step(1),
        "=": () => step(1),
        "-": () => step(-1),
        "0": () => zoom(1),
      };
      const now = does[e.key];
      if (!now) return;
      e.preventDefault();
      now();
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [desk, newest, leaf, size, step, zoom]);
  // The next time, the paper opens at an issue again.
  useEffect(() => () => void (desk.shelf = false), [desk]);
  const go = (entry: Entry) => {
    desk.set({ paper: false });
    desk.goTo(entry.x, entry.z, 24);
  };
  const { banner } = PLANS[style];
  const own = fixed(style);
  const day = dateline(style, new Date(Date.parse(session.scene.from) + page.days[1] * 86400000));
  // A sober paper has only news.
  const wild = isWild(session) && !session.watching ? wildNotices(session.side, at) : null;
  const [ear, other, ...little] = head.sober
    ? []
    : (wild?.notices ?? notices(style, at, session.theatre.look));
  const lines = wild?.small ?? smalls(style, at);
  // They answer to the war as it stands, but do not change while the page is read.
  // oxlint-disable-next-line react/exhaustive-deps
  const ads = useMemo(
    () => (head.sober ? [] : adverts(session, style, at, press)),
    [session, style, at, press],
  );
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
      {ear ? <Ear of={ear} /> : <span />}
      <div className="nameplate">
        <p className="motto">
          <Say>{head.motto}</Say>
        </p>
        <h1>{head.name}</h1>
        {head.english && <p className="english">{head.english}</p>}
      </div>
      {other ? <Ear of={other} /> : <span />}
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
    <div className="headline" {...inEnglish(lead)}>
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
      return (
        <FrontMap at={middle} name={near} text={mapLine(session, press, press.town(near))} press={press} />
      );
    if (b === "lead")
      return (
        lead && (
          <section className="lead" {...inEnglish(lead)}>
            {!banner && headline}
            <Body story={lead} />
          </section>
        )
      );
    if (b === "feature")
      return (
        feature && (
          <section className="feature" {...inEnglish(feature)}>
            <h3>
              <Head story={feature} go={go} />
            </h3>
            <Body story={feature} />
          </section>
        )
      );
    return (print || event?.at) && <Picture print={print} press={press} none={none} />;
  };
  const used = PLANS[style].groups.some((g) => g.top.includes("feature"));
  const pieces = [
    ...(used ? rest : page.stories).map((s, i) => (
      <article key={s.key} data-face={i % 4} {...inEnglish(s)}>
        <h3>
          <Head story={s} go={go} />
        </h3>
        <Body story={s} />
      </article>
    )),
    ...(small || event?.at
      ? [
          <div className="small" key="small">
            <Picture print={small} press={press} none={none} />
          </div>,
        ]
      : []),
    <article key="sums" data-face={0} data-plain={plain?.sums.map(([what, n]) => `${what}: ${n}`).join(". ")}>
      <h3>
        <Say>{period() === "week" ? own.figures : `The ${period()} in figures`}</Say>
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
    <article key="sky" data-face={1} data-plain={plain?.weather}>
      <h3>
        <Say>{own.weather}</Say>
      </h3>
      <p>{page.weather}</p>
    </article>,
    ...page.briefs.map((b) => (
      <article key={b.text} data-face={5} data-plain={b.plain}>
        <p>{b.text}</p>
      </article>
    )),
    ...page.history.map((h) => (
      <article key={h.text} data-face={2} data-plain={h.plain}>
        <h3>
          <Say>{own.history}</Say>
        </h3>
        <p>
          {h.text} <Wiki page={h.page} />
        </p>
      </article>
    )),
    ...ads.map((ad) => <Advert key={String(ad.firm)} ad={ad} />),
    ...(head.sober || !lines.length ? [] : [<SmallPrint key="lines" title={own.small} lines={lines} />]),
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
      <div className="newsroom" ref={room} role="dialog" aria-modal aria-label="Newspaper">
        {!shelf && (
          <Gloss
            key={`${at} ${pressed}`}
            room={room}
            go={(id) => {
              const entry = entries.find((e) => e.id === id);
              if (entry) go(entry);
            }}
          />
        )}
        <nav>
          {!shelf && (
            <p className="week">
              <b>{`${capital(period())} ${at + 1}`}</b> {weekOf(session, at)}
            </p>
          )}
          <Icon name="All issues" keys="↑" on={desk.shelf} onClick={() => desk.set({ shelf: !desk.shelf })}>
            <LayoutGrid />
          </Icon>
          <Icon name={previous} keys="←" onClick={() => leaf(-1)}>
            <ChevronLeft />
          </Icon>
          <Icon name={following} keys="→" onClick={() => leaf(1)}>
            <ChevronRight />
          </Icon>
          {!desk.shelf && (
            <>
              <Icon name="Smaller" keys="−" onClick={() => step(-1)}>
                <ZoomOut opacity={size > 1 ? 1 : 0.35} />
              </Icon>
              <Icon
                name="Larger"
                about="Or a double click. Pull the page with the mouse."
                keys="+"
                onClick={() => step(1)}
              >
                <ZoomIn opacity={size < most ? 1 : 0.35} />
              </Icon>
            </>
          )}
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
        {!desk.shelf && (
          <>
            <button className="leaf" aria-label={previous} disabled={at === 0} onClick={() => leaf(-1)}>
              <ChevronLeft />
              {at > 0 && <span>{weekOf(session, at - 1)}</span>}
            </button>
            <button className="leaf" aria-label={following} disabled={at === newest} onClick={() => leaf(1)}>
              <ChevronRight />
              {at < newest && <span>{weekOf(session, at + 1)}</span>}
            </button>
          </>
        )}
        {desk.shelf ? (
          <Shelf
            at={at}
            press={press}
            open={(n) => {
              turn(n);
              desk.set({ shelf: false });
            }}
          />
        ) : (
          wrap(
            <main
              className="newspaper"
              data-unset={!set || !landed || undefined}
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
            </main>,
          )
        )}
      </div>
    </InEnglish>
  );
}
