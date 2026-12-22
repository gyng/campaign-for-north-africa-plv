// How a number comes about: each part moves a bar on from where the last one ended.
import type { CSSProperties } from "react";
import { Tip } from "./kit.tsx";

export type Part = { name: string; value: number; about: string };
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(1)}`;

/** `sides` colours what helps the one and the other. */
export function Sums({ parts, total, sides }: { parts: Part[]; total: string; sides?: [number, number] }) {
  let at = 0;
  const steps = parts.map((p) => {
    const from = at;
    at += p.value;
    return { ...p, from, to: at };
  });
  const ends = [0, ...steps.map((s) => s.to)];
  const [low, high] = [Math.min(...ends), Math.max(...ends)];
  const spot = (v: number) => ((v - low) / (high - low || 1)) * 100;
  const bar = (a: number, b: number) =>
    ({
      "--from": `${spot(Math.min(a, b))}%`,
      "--wide": `${Math.abs(spot(b) - spot(a))}%`,
      "--zero": `${spot(0)}%`,
    }) as CSSProperties;
  const tone = (v: number) => (sides && v ? `side${sides[v > 0 ? 0 : 1]}` : "");
  return (
    <div className="sums">
      {steps.map((s) => (
        <Tip key={s.name} text={s.about}>
          <div className={tone(s.value)}>
            <span>{s.name}</span>
            <b style={bar(s.from, s.to)} />
            <span>{signed(s.value)}</span>
          </div>
        </Tip>
      ))}
      <div className={`total ${tone(at)}`}>
        <span>{total}</span>
        <b style={bar(0, at)} />
        <span>{signed(at)}</span>
      </div>
    </div>
  );
}
