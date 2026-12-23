// What a unit says, in English, or what the camera director shows: one small line above the strip.
import { mention } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Rich } from "./Rich.tsx";

export function Subtitle() {
  const { line, caption } = useDesk();
  if (!line)
    return caption ? (
      <p className="subtitle" key={caption}>
        <span>
          <Rich text={caption} />
        </span>
      </p>
    ) : null;
  return (
    <p className="subtitle" key={line.text}>
      <b>
        <Rich text={mention(line.unit)} />
      </b>
      <span>{line.english ?? line.text}</span>
    </p>
  );
}
