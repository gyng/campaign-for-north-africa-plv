// How far one place is from another, and which way.
import { ArrowRight } from "lucide-react";
import { KM } from "../../data/words.ts";
import type { Grid } from "../../sim/hex.ts";

export function Way({ grid, from, to }: { grid: Grid; from: number; to: number }) {
  const [x, z] = grid.centre(from);
  const [u, v] = grid.centre(to);
  const turn = (Math.atan2(v - z, u - x) * 180) / Math.PI;
  return (
    <span className="way">
      <ArrowRight size={13} style={{ rotate: `${turn}deg` }} aria-hidden="true" />
      {Math.round(Math.hypot(u - x, v - z) * KM)} km
    </span>
  );
}
