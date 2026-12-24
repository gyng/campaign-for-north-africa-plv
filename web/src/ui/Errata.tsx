// A small mark beside something that differs from the record, or that nobody is sure of.
import { Info } from "lucide-react";
import { ERRATA } from "../data/errata.ts";
import { Tip } from "./kit.tsx";

/** Two armies may have a division of the same number, so with `at`, the theatre, a text for that one goes first. */
export function Errata({ of, at }: { of: string; at?: string }) {
  const text = ERRATA[`${at}: ${of}`] ?? ERRATA[of];
  if (!text) return null;
  return (
    <Tip text={text}>
      <span className="errata" tabIndex={0} role="note" aria-label={text}>
        <Info size={12} />
      </span>
    </Tip>
  );
}
