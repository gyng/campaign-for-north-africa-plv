// A small book that opens the Wikipedia article about what stands before it.
import { BookOpen } from "lucide-react";
import { wiki } from "../data/wiki.ts";
import { Tip } from "./kit.tsx";

const TONGUES: Record<string, string> = { it: "Italian", de: "German" };

export function Wiki({ page }: { page?: string }) {
  if (!page) return null;
  const [, tongue, name] = /^(?:(it|de):)?(.+)$/.exec(page) ?? [];
  const said = `${tongue ? `${TONGUES[tongue]} Wikipedia` : "Wikipedia"}: ${name}`;
  return (
    <Tip text={said}>
      <a className="wiki" href={wiki(page)} target="_blank" rel="noreferrer" aria-label={said}>
        <BookOpen size={13} />
      </a>
    </Tip>
  );
}
