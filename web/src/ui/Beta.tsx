import type { ReactNode } from "react";
import { CHANGES } from "../data/changelog.ts";
import { REPO, SHORT } from "../data/links.ts";

/** What this is and where it comes from, in the corner. The menu puts its smaller pages beside it. */
export function Beta({ children }: { children?: ReactNode }) {
  return (
    <footer id="beta">
      <a href={REPO} target="_blank" rel="noreferrer">
        BETA {CHANGES[0].version} {SHORT}
      </a>
      {children}
    </footer>
  );
}
