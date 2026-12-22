// What a unit says, above the strip, and in English where it speaks another language.
import { mention } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Rich } from "./Rich.tsx";

export function Subtitle() {
  const { line } = useDesk();
  if (!line) return null;
  return (
    <p className="subtitle" key={line.text}>
      <b>
        <Rich text={mention(line.unit)} />
      </b>
      <span>{line.english ?? line.text}</span>
      {line.english && <i>{line.text}</i>}
    </p>
  );
}
