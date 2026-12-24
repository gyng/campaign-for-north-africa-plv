// One advertisement in the newspaper, in one of a few layouts, with a small block of ink for a picture.
import { type CSSProperties, createContext, useContext } from "react";
import type { Advert as Ad, Art } from "../data/goods.ts";
import type { Words } from "../data/tongues.ts";

/** Solid shapes with cut lines, as a cheap block prints them. `b` is black, `w` is cut away. */
const ARTS: Record<Art, [b: string, w: string]> = {
  tin: [
    "M14 14h30l6 6v38H14z M20 8h14v8H20z M42 10l8 3-3 8-8-3z",
    "M20 22h24v3H20z M20 28l24 24-3 3L20 34z M44 28L20 52l3 3 21-21z",
  ],
  bottle: ["M27 4h10v14l7 9v31a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4V27l7-9z", "M24 33h16v18H24z M29 6h2v11h-2z"],
  boot: [
    "M20 6h18v28l16 8c5 2 6 8 6 12H14c0-10 6-16 6-26z M12 56h50v5H12z",
    "M24 12h12v2H24z M24 18h12v2H24z M24 24h12v2H24z M30 34l10 5-1 2-10-5z",
  ],
  razor: [
    "M12 12h40v12H12z M28 24h8v36h-8z",
    "M16 17h32v2H16z M30 30h4v2h-4z M30 36h4v2h-4z M30 42h4v2h-4z M30 48h4v2h-4z",
  ],
  lamp: [
    "M24 16h16l5 8v24l-5 6H24l-5-6V24z M22 54h20v7H22z M26 8h12v7H26z",
    "M24 26h16v20H24z M31 30c4 5 5 8 1 13-5-4-4-8-1-13z",
  ],
  wireless: [
    "M10 18a10 10 0 0 1 10-10h24a10 10 0 0 1 10 10v42H10z",
    "M16 16h32v3H16z M16 23h32v3H16z M16 30h32v3H16z M22 42a5 5 0 1 1-.1 0z M42 42a5 5 0 1 1-.1 0z M29 44h6v7h-6z",
  ],
  lorry: [
    "M4 18h36v28H4z M42 26h12l7 10v10H42z M8 48a6 6 0 1 0 12 0z M44 48a6 6 0 1 0 12 0z",
    "M9 23h26v2H9z M9 29h26v2H9z M9 35h26v2H9z M46 30h7l4 6H46z",
  ],
  cup: [
    "M12 26h34v14a12 12 0 0 1-12 12H24a12 12 0 0 1-12-12z M46 28h5a8 8 0 0 1 0 16h-6v-4h5a4 4 0 0 0 0-8h-4z M8 55h42v4H8z M22 8c5 5-4 8 1 14h-3c-5-6 4-8-1-14z M34 8c5 5-4 8 1 14h-3c-5-6 4-8-1-14z",
    "M17 31h3v11h-3z",
  ],
  plate: [
    "M4 40h56c-2 10-14 16-28 16S6 50 4 40z M14 38c0-14 36-14 36 0z",
    "M20 36c4-9 10-9 12 0h-2c-2-6-6-6-8 0z M32 36c4-9 10-9 12 0h-2c-2-6-6-6-8 0z M12 45h40v2H12z",
  ],
  pen: ["M46 6l12 12-30 30-16 6 5-17z M8 58h46v3H8z", "M44 14l6 6-20 20-2-2 18-18-4-4z"],
  umbrella: [
    "M32 8c16 0 26 11 27 25-4-4-9-4-13 0-4-4-10-4-14 0-4-4-10-4-14 0-4-4-9-4-13 0C6 19 16 8 32 8z M30 30h4v22c0 10-14 10-14 1h4c0 5 6 5 6-1z",
    "M31 12h2v18h-2z M20 15l2 1c-3 4-4 9-4 14h-2c0-6 1-11 4-15z",
  ],
  eye: [
    "M2 34C14 14 50 14 62 34 50 52 14 52 2 34z M6 20C18 6 46 6 58 20l-3 3C44 11 20 11 9 23z",
    "M8 34c10-14 38-14 48 0-10 12-38 12-48 0z M32 22a12 12 0 1 0 .1 0z",
  ],
  coin: [
    "M32 6a24 24 0 1 0 .1 0z M10 58h44v3H10z",
    "M32 14l4.700 11 12 1-9 8 2.800 11.600L32 39.500l-10.500 6.100L24.300 34l-9-8 12-1z",
  ],
  soap: [
    "M10 30h44a6 6 0 0 1 6 6v14a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V36a6 6 0 0 1 6-6z M18 10a6 6 0 1 1-.1 0z M34 14a5 5 0 1 1-.1 0z M46 6a4 4 0 1 1-.1 0z",
    "M12 37h40v12H12z M16 13a2 2 0 1 1-.1 0z",
  ],
};
function Block({ art }: { art: Art }) {
  const [black, cut] = ARTS[art];
  return (
    <svg className="block" viewBox="0 0 64 64" aria-hidden>
      <path d={black} />
      <path className="cut" d={cut} />
    </svg>
  );
}

/** Set by the paper: whether the reader asked for English. */
export const InEnglish = createContext(false);
/** Text of the paper in its own language, with the English on a hover, or the other way round. */
export function Say({ children }: { children: Words }) {
  const english = useContext(InEnglish);
  if (typeof children === "string") return children;
  const [own, plain] = children;
  return english ? (
    <span lang="en">{plain}</span>
  ) : (
    <span data-plain={plain} data-own>
      {own}
    </span>
  );
}

/** Letters in the longest word, which decides how large a name can be in a narrow column. Chinese signs are wider. */
function longest(name: string) {
  const words = name.split(/[ \u00AD-]/).map((w) => w.length * (/[\u3040-\u9fff]/.test(w) ? 1.45 : 1));
  return { "--w": Math.max(...words) } as CSSProperties;
}

export function Advert({ ad: { kit, art, firm, line, text, price } }: { ad: Ad }) {
  const english = useContext(InEnglish);
  const name = typeof firm === "string" ? firm : firm[english ? 1 : 0];
  return (
    <div className="advert" data-kit={kit}>
      <em>
        <Say>{line}</Say>
      </em>
      {art && (
        <div className="art">
          <Block art={art} />
        </div>
      )}
      <strong style={longest(name)}>
        <Say>{firm}</Say>
      </strong>
      <p>
        <Say>{text}</Say>
      </p>
      {price && <span className="price">{price}</span>}
    </div>
  );
}
export function SmallPrint({ title, lines }: { title: Words; lines: (readonly [Words, Words])[] }) {
  return (
    <div className="advert" data-kit="small">
      <strong style={longest(typeof title === "string" ? title : title[0])}>
        <Say>{title}</Say>
      </strong>
      {lines.map(([what, text]) => (
        <p key={String(what)}>
          <b>
            <Say>{what}</Say>.
          </b>{" "}
          <Say>{text}</Say>
        </p>
      ))}
    </div>
  );
}
