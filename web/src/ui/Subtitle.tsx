// What a unit says, in English, or what the camera director shows and why: small lines above the strip.
import { mention } from "../data/words.ts";
import { useDesk } from "./desk.ts";
import { Rich } from "./Rich.tsx";
import { Tug } from "./Tug.tsx";

function Scene() {
  const { scene, session } = useDesk();
  if (!scene) return null;
  const b = session.battles.find((f) => f.hex === scene.hex);
  return (
    <div className="scene" key={scene.title}>
      <h3>
        <Rich text={scene.title} />
      </h3>
      {scene.why && (
        <p>
          <Rich text={scene.why} />
        </p>
      )}
      {b && <Tug b={b} />}
    </div>
  );
}
export function Subtitle() {
  const { line } = useDesk();
  if (!line) return <Scene />;
  return (
    <p className="subtitle" key={line.text}>
      <b>
        <Rich text={mention(line.unit)} />
      </b>
      <span>{line.english ?? line.text}</span>
    </p>
  );
}
