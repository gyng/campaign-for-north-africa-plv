import { CHANGES } from "../data/changelog.ts";
import { REPO, SHORT } from "../data/links.ts";

/** What this is and where it comes from, in the corner. */
export function Beta() {
  return (
    <a id="beta" href={REPO} target="_blank" rel="noreferrer">
      BETA {CHANGES[0].version} {SHORT}
    </a>
  );
}
