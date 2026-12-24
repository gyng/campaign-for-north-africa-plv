// The whole theatre in a corner. Click or drag on it to look there.
import { isThin } from "../data/stock.ts";
import { type PointerEvent, useEffect, useRef } from "react";
import { COUNTRY, SIDE } from "../data/look.ts";
import { useDesk } from "./desk.ts";

/** The most room that it takes, in pixels. */
const [MOST_WIDE, MOST_TALL] = [246, 170];

/** As in the rules, `rain_reach`. */
const RAIN_REACH = 12;

export function MiniMap() {
  const desk = useDesk();
  const { session } = desk;
  const { cols, rows, row } = session.catalog;
  const canvas = useRef<HTMLCanvasElement>(null);
  const land = useRef<ImageBitmap | null>(null);
  const wash = useRef<OffscreenCanvas | null>(null);
  /** Pixels to a hex. */
  const K = Math.min(MOST_WIDE / cols, MOST_TALL / (rows * row));
  const [w, h] = [Math.round(cols * K), Math.round(rows * row * K)];
  // The buttons stand on top of it.
  useEffect(() => document.documentElement.style.setProperty("--mini", `${h}px`), [h]);

  useEffect(() => {
    const terrain = session.core.layer("terrain");
    const road = session.core.layer("road");
    const { ground } = COUNTRY[session.theatre.look];
    const flat = new OffscreenCanvas(cols * 2, rows);
    const g = flat.getContext("2d") as OffscreenCanvasRenderingContext2D;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        g.fillStyle = road[i] ? "#5c4a35" : terrain[i] ? ground[terrain[i]] : "#17323c";
        g.fillRect(c * 2 + (r & 1), r, 2, 1);
      }
    // A campaign that is winter from end to end.
    if (session.theatre.look === "taiga") {
      g.globalCompositeOperation = "source-atop";
      g.fillStyle = "#e9eff28c";
      for (let i = 0; i < cols * rows; i++)
        if (terrain[i] && !road[i])
          g.fillRect((i % cols) * 2 + (Math.floor(i / cols) & 1), Math.floor(i / cols), 2, 1);
    }
    land.current = flat.transferToImageBitmap();
  }, [session, cols, rows]);

  useEffect(() => {
    const g = canvas.current?.getContext("2d");
    if (!g || !land.current) return;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.globalAlpha = 0.85;
    g.drawImage(land.current, 0, 0, w, h);
    g.globalAlpha = 1;
    if (desk.layer && desk.paint) {
      const { paint } = desk;
      const image = new ImageData(cols * 2, rows);
      for (let i = 0; i < cols * rows; i++) {
        const strength = paint[i * 4 + 3];
        if (!strength) continue;
        const r = Math.floor(i / cols);
        const at = (r * cols * 2 + (i % cols) * 2 + (r & 1)) * 4;
        for (let k = 0; k < 8; k++) {
          const p = i * 4 + (k & 3);
          image.data[at + k] = (k & 3) === 3 ? Math.min(255, strength * 1.25) : (paint[p] / strength) * 255;
        }
      }
      wash.current ??= new OffscreenCanvas(cols * 2, rows);
      wash.current.getContext("2d")?.putImageData(image, 0, 0);
      g.drawImage(wash.current, 0, 0, w, h);
    }
    // A storm or rain over its third, in slanted lines.
    const { sky, region } = session.hud;
    // Weather over the whole map needs no mark.
    if (sky > 1 && !session.theatre.wide) {
      const wide = w / 3;
      g.save();
      g.beginPath();
      if (sky === 2) g.rect(region * wide, 0, wide, h);
      else {
        // Rain does not get far from the sea, but in a wet country it falls everywhere.
        const reach = session.theatre.look === "desert" ? RAIN_REACH : 255;
        const far = session.core.layer("fromSea");
        for (let c = Math.floor((region * cols) / 3); c < ((region + 1) * cols) / 3; c++) {
          let r = 0;
          while (r < rows && far[r * cols + c] <= reach) r++;
          g.rect(c * K, 0, K + 0.5, r * row * K);
        }
      }
      g.clip();
      g.fillStyle = sky === 2 ? "#e0a95840" : "#6f8ea840";
      g.fillRect(region * wide, 0, wide, h);
      g.strokeStyle = sky === 2 ? "#ffd89a70" : "#cfe2f070";
      g.lineWidth = 0.6;
      g.beginPath();
      for (let x = region * wide - h; x < (region + 1) * wide; x += 5) {
        g.moveTo(x + h * (sky === 2 ? 1 : 0.4), 0);
        g.lineTo(x, h);
      }
      g.stroke();
      g.restore();
    }
    session.towns.forEach((t, i) => {
      if (session.catalog.towns[i].size < 2) return;
      g.fillStyle = "#fff4dc";
      g.fillRect(t.x * K - 1, t.z * K - 1, 2, 2);
    });
    // Dumps are dots: amber, or red when nearly empty.
    for (const d of session.dumps.values()) {
      if (d.side !== session.side && !session.watching) continue;
      const thin = isThin(d);
      g.fillStyle = thin ? "#ff4a30" : "#ffbe3d";
      g.beginPath();
      g.arc(d.x * K, d.z * K, thin ? 2 : 1.4, 0, 7);
      g.fill();
    }
    for (const u of session.units.values()) {
      g.fillStyle = "#14130f";
      g.fillRect(u.x * K - 3, u.z * K - 3, 6, 6);
      g.fillStyle = desk.picked.includes(u.id) ? "#ffcf5c" : SIDE[u.side];
      g.fillRect(u.x * K - 2, u.z * K - 2, 4, 4);
    }
    g.strokeStyle = "#ff5a36";
    for (const b of session.battles) {
      if (!session.sight[b.hex]) continue;
      g.beginPath();
      g.arc(b.x * K, b.z * K, 5, 0, 7);
      g.stroke();
    }
    const v = desk.frame();
    g.strokeStyle = "#fff4dc";
    g.lineWidth = 1;
    g.beginPath();
    v.forEach(([x, z], i) => (i ? g.lineTo(x * K, z * K) : g.moveTo(x * K, z * K)));
    g.closePath();
    g.stroke();
  });

  const look = (e: PointerEvent<HTMLCanvasElement>) => {
    if (e.type === "pointermove" && !(e.buttons & 1)) return;
    const box = e.currentTarget.getBoundingClientRect();
    desk.goTo((e.clientX - box.left) / K, (e.clientY - box.top) / K);
  };
  return (
    <canvas
      id="mini"
      ref={canvas}
      width={w * 2}
      height={h * 2}
      style={{ width: w, height: h }}
      aria-label="Map of the whole front"
      onPointerDown={look}
      onPointerMove={look}
    />
  );
}
