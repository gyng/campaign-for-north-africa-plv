import { useEffect, useRef } from "react";
import { brush } from "./brush.ts";

export function Marker() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => brush(ref.current!), []);
  return <canvas ref={ref} className="marker" aria-hidden />;
}
