import { useId } from "react";
import { type Person, personIn } from "../data/people.ts";
import type { UnitKind } from "../sim/core.ts";
import type { Unit } from "../sim/session.ts";
import { Tip } from "./kit.tsx";

/** Who leads a unit. A battlegroup has only an officer nobody wrote down. */
export const leaderOf = (scenario: string, kind: UnitKind, u: Unit, date: string) =>
  u.led > 0
    ? (personIn(scenario, "leader") ?? personIn(scenario, "axis"))
    : u.group
      ? undefined
      : personIn(scenario, kind.key, date);

/** An officer whose face is lost in the shadow of the cap, lit and grained like the old photographs. */
function Nobody({ size }: { size: string }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}${name})`;
  return (
    <svg className={`portrait nobody ${size}`} viewBox="0 0 64 80" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}wall`} cx="0.35" cy="0.35" r="0.9">
          <stop offset="0" stopColor="#b3a995" />
          <stop offset="1" stopColor="#5d5549" />
        </radialGradient>
        <linearGradient id={`${id}cloth`} x1="0" y1="0" x2="1" y2="0.5">
          <stop offset="0" stopColor="#8b8069" />
          <stop offset="0.55" stopColor="#5f5646" />
          <stop offset="1" stopColor="#38322a" />
        </linearGradient>
        <linearGradient id={`${id}face`} x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0" stopColor="#2a251f" />
          <stop offset="0.45" stopColor="#4a4237" />
          <stop offset="1" stopColor="#8d806b" />
        </linearGradient>
        <filter id={`${id}grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" />
          <feColorMatrix values="0 0 0 0 0.1  0 0 0 0 0.09  0 0 0 0 0.07  0.9 0 0 0 -0.3" />
        </filter>
      </defs>
      <rect width="64" height="80" fill={paint("wall")} />
      <path d="M2 80c1-14 8-19 21-23l9 6 9-6c13 4 20 9 21 23z" fill={paint("cloth")} />
      <path d="M25 47h14v11l-7 8-7-8z" fill="#4a4237" />
      <path d="M21 31h22l-1 11c-1 8-5 13-10 13s-9-5-10-13z" fill={paint("face")} />
      <path d="m24 55 8 11 8-11 4 4-9 14h-6l-9-14z" fill="#766b57" />
      <path d="m32 66-3 14h6z" fill="#453e33" />
      <path d="M12 21c4-9 12-12 20-12s16 3 20 12l-7 7H19z" fill={paint("cloth")} />
      <path d="M18 25h28v5H18z" fill="#38322a" />
      <path d="M17 30c9-3 21-3 30 0l1 4c-9-3-23-3-32 0z" fill="#1d1915" />
      <rect width="64" height="80" filter={paint("grain")} opacity="0.5" />
    </svg>
  );
}

/** A commander's photograph, with who took it in the tooltip, or a drawn officer where there is none. */
export function Portrait({ of, size = "" }: { of?: Person; size?: "" | "small" | "tiny" }) {
  if (!of) return <Nobody size={size} />;
  return (
    <Tip
      text={
        <>
          <b>{of.name}</b>, {of.rank}
          {of.under && <small>Under {of.under}</small>}
          {of.field && <small>In the field: {of.field}</small>}
          <small>
            {of.photo ? `Photo: ${of.photo.credit}, ${of.photo.licence}` : "No free photograph found"}
          </small>
        </>
      }
    >
      {of.photo ? (
        <img className={`portrait ${size}`} src={`./people/${of.photo.file}`} alt={of.name} />
      ) : (
        <span>
          <Nobody size={size} />
        </span>
      )}
    </Tip>
  );
}
