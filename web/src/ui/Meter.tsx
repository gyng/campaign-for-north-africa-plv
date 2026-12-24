import { useEffect, useState } from "react";
import { useDesk } from "./desk.ts";

/** How often the map was drawn in the last second. */
export function Meter() {
  const desk = useDesk();
  const [rate, show] = useState<number | null>(null);
  useEffect(() => {
    let [frames, at] = [desk.frames, performance.now()];
    const timer = setInterval(() => {
      const now = performance.now();
      show(Math.round(((desk.frames - frames) * 1000) / (now - at)));
      [frames, at] = [desk.frames, now];
    }, 1000);
    return () => clearInterval(timer);
  }, [desk]);
  return <div id="meter">{rate ?? "–"} fps</div>;
}
