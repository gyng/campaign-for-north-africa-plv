// What wings on a job do, in numbers. The aircraft panel and the page under the hood share it.
import type { Catalog } from "../sim/core.ts";

export const JOBS = ["cover", "strike", "roads", "ports", "sea", "recon"] as const;
export type Job = (typeof JOBS)[number];
const share = (v: number) => `${Math.round(v * 100)}%`;

export function effect(c: Catalog, job: Job, wings: number): string {
  switch (job) {
    case "cover":
      return `Enemy wings do ${share(Math.min(wings * c.airCover, 0.8))} less`;
    case "strike":
      return `${(wings * c.airStrike).toFixed(1)} steps in your favour, shared by all fights`;
    case "roads":
      return `${share(wings * c.airHunt)} chance a stage to hit each enemy column, which loses ${share(c.airWreck)} of its trucks`;
    case "ports":
      return `${(wings * c.airPort).toFixed(2)} levels a stage off the busiest enemy port`;
    case "sea":
      return `Sinkings change by ${share(wings * c.airSea)}`;
    default:
      return `Every unit sees ${Math.floor(wings / c.airRecon)} hexes further`;
  }
}
