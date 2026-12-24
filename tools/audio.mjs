// What tools/sfx.mjs and tools/barks.mjs share: buying from ElevenLabs, and measuring and mixing samples.
import { spawnSync } from "node:child_process";
import { rmSync, writeFileSync } from "node:fs";

export const RATE = 48000;
/** Leave the account this much, whatever is asked for. */
export const FLOOR = 20_000;

/** Left behind by a request whose answer never came. It may have been charged, so it is not sent again. */
export const asked = (file) => `${file}.asked`;

export async function api(path, body, wait = 15) {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw Error("Set ELEVENLABS_API_KEY first");
  const res = await fetch(`https://api.elevenlabs.io/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "xi-api-key": key,
      ...(body instanceof FormData ? {} : { "Content-Type": "application/json" }),
    },
    body: body instanceof FormData ? body : body && JSON.stringify(body),
    redirect: "error",
    signal: AbortSignal.timeout(120_000),
  });
  // Refused, so not charged. Anything else is never sent twice.
  if (res.status === 429 && wait <= 120) {
    await new Promise((done) => setTimeout(done, wait * 1000));
    return api(path, body, wait * 2);
  }
  if (!res.ok) {
    const e = Error(`ElevenLabs ${res.status} ${(await res.text()).slice(0, 200)}`);
    throw Object.assign(e, { refused: res.status < 500 });
  }
  return res;
}
export async function left() {
  const s = await (await api("user/subscription")).json();
  return s.character_limit - s.character_count;
}

let lost = 0;
/** Buys one recording into a file. Gives what it cost, or null when no answer came. */
export async function buy(path, body, file) {
  writeFileSync(asked(file), "", { flag: "wx" });
  try {
    const res = await api(path, body);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()), { flag: "wx" });
    rmSync(asked(file));
    lost = 0;
    console.log(file);
    return +(res.headers.get("character-cost") ?? 0);
  } catch (e) {
    if (e.refused) {
      rmSync(asked(file));
      throw e;
    }
    console.log(`${file} skipped: ${e.message}`);
    if (++lost === 3) throw Error("Three answers in a row went missing", { cause: e });
    return null;
  }
}

export const db = (x) => 20 * Math.log10(Math.max(x, 1e-6));
export const amp = (d) => 10 ** (d / 20);
export const raw = (channels) => ["-f", "f32le", "-ac", `${channels}`, "-ar", `${RATE}`];
export function ff(args, input) {
  const r = spawnSync("ffmpeg", ["-hide_banner", "-nostats", ...args], { input, maxBuffer: 1 << 28 });
  if (r.status) throw Error(`${r.stderr}`.slice(-600));
  return r;
}
export const bytes = (x) => Buffer.from(x.buffer, x.byteOffset, x.byteLength);
export function samples(file, channels) {
  const b = ff(["-loglevel", "error", "-i", file, ...raw(channels), "pipe:1"]).stdout;
  return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
}
export const peak = (x) => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0);
/** The loudest 0.4 seconds, in LUFS. */
export function loudness(x, channels) {
  const { stderr } = ff(
    [...raw(channels), "-i", "pipe:0", "-af", "apad=pad_dur=1,ebur128", "-f", "null", "-"],
    bytes(x),
  );
  return Math.max(...[...`${stderr}`.matchAll(/M:\s*(-?[\d.]+)/g)].map((m) => +m[1]));
}
