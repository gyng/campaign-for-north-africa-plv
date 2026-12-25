// Recorded sound, from the cues in art/sfx/cues.json.
//   node tools/sfx.mjs                  lists what is missing
//   node tools/sfx.mjs render [cue…]    buys missing takes from ElevenLabs (needs ELEVENLABS_API_KEY)
//   node tools/sfx.mjs pack [cue…]      trims, joins and levels the takes and rewrites web/public/sfx
// A cue with `make` costs nothing: tools/foley.mjs puts it together from other takes when it is packed.
// A take that exists is never bought again, and a call that may have been charged is never repeated.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { FLOOR, RATE, amp, asked, buy, bytes, db, ff, left, loudness, peak, raw, samples } from "./audio.mjs";
import { mix } from "./foley.mjs";

const RAW = "art/sfx/raw";
const OUT = "web/public/sfx";
/** Every single sound and every loop is packed this loud, in LUFS. The mix is in web/src/data/sound.ts. */
const [SINGLE, BED] = [-16, -20];
/** Highest peak, and how much of it a limiter may take off. */
const [TOP, SHAVE] = [-2, 4];
/** Seconds, the same as in web/src/data/sound.ts. */
const LOOP_PAD = 0.1;
/** Credits for a second of sound, a little more than nine takes have cost. The answers name a far lower price. */
const PRICE = 240;
const { dry, bed, cues } = JSON.parse(readFileSync("art/sfx/cues.json", "utf8"));
const [mode = "list", ...only] = process.argv.slice(2);

const missing = Object.entries(cues)
  .filter(([id]) => !only.length || only.includes(id))
  .flatMap(([id, c]) =>
    Array.from({ length: c.takes ?? 0 }, (_, i) => ({ c, file: `${RAW}/${id}-${i + 1}.mp3` })),
  )
  .filter((j) => !existsSync(j.file) && !existsSync(asked(j.file)));

async function render() {
  mkdirSync(RAW, { recursive: true });
  const start = await left();
  console.log(`${missing.length} takes to buy, ${start} credits left`);
  let spent = 0;
  for (const { c, file } of missing) {
    // The account counts some minutes late, so the takes are counted here too.
    if (Math.min(await left(), start - spent) - c.s * PRICE < FLOOR)
      throw Error("Stopped at the credit floor");
    await buy(
      "sound-generation?output_format=mp3_44100_192",
      {
        text: c.bare ? c.text : `${c.text} ${c.loop ? bed : dry}`,
        model_id: "eleven_text_to_sound_v3",
        duration_seconds: c.s,
        prompt_influence: 0.7,
        loop: !!c.loop,
      },
      file,
    );
    spent += c.s * PRICE;
  }
  console.log(`About ${spent} credits used, ${await left()} left`);
}

/** From the first sound to `max` seconds later, faded out at the end. */
function single(c, x) {
  const top = peak(x);
  const from = Math.max(0, x.findIndex((v) => Math.abs(v) > top * 0.06) - RATE * 0.002) | 0;
  const cut = x.slice(from, from + Math.round(c.max * RATE));
  const [rise, fall] = [RATE * 0.001, cut.length * 0.3];
  return cut.map((v, i) => v * Math.min(1, i / rise, (cut.length - i) / fall));
}

/** The end is faded into the start, so that the join is as smooth as the middle. With a `beat` that fits, both ends are the
 * same sound, and would be louder together. */
function join(x, beat) {
  const n = x.length / 2;
  const fade = RATE / 2;
  // Whole Opus packets, so that nothing is padded.
  const size = Math.floor((n - fade) / 960) * 960;
  const out = x.slice(0, size * 2);
  for (let i = 0; i < fade * 2; i++) {
    const t = ((i >> 1) / fade) * (Math.PI / 2);
    const [rise, fall] = beat ? [Math.sin(t) ** 2, Math.cos(t) ** 2] : [Math.sin(t), Math.cos(t)];
    out[i] = x[i] * rise + x[size * 2 + i] * fall;
  }
  return out;
}
/** Pulls loud and quiet stretches together. `by` 1 would make them all the same. */
function even(x, by) {
  const n = x.length / 2;
  const [step, reach] = [RATE / 10, 8];
  const count = Math.round(n / step);
  const power = Array.from({ length: count }, (_, i) =>
    x
      .subarray(Math.floor((i * n) / count) * 2, Math.floor(((i + 1) * n) / count) * 2)
      .reduce((s, v) => s + v * v, 0),
  );
  const near = power.map((_, i) => {
    let s = 0;
    for (let k = -reach; k <= reach; k++)
      s += power[(i + k + count) % count] * (1 + Math.cos((k / (reach + 1)) * Math.PI));
    return s;
  });
  const mean = near.reduce((s, v) => s + v, 0) / count;
  const gain = near.map((p) => Math.min(3, (mean / p) ** (by / 2)));
  return x.map((v, i) => {
    const at = (((i >> 1) + 0.5) / n) * count - 0.5 + count;
    const [k, f] = [Math.floor(at), at % 1];
    return v * (gain[k % count] * (1 - f) + gain[(k + 1) % count] * f);
  });
}
/** All the takes on top of each other, each starting at a different place. */
function loop(c, takes) {
  const parts = takes.map((x) => join(x, c.beat));
  const size = Math.min(...parts.map((p) => p.length));
  let x = new Float32Array(size);
  parts.forEach((p, k) => {
    const shift = Math.floor((k * size) / parts.length / 2) * 2;
    for (let i = 0; i < size; i++) x[(i + shift) % size] += p[i];
  });
  if (c.even) x = even(x, c.even);
  // A little of the other end on both sides. The game loops inside it, clear of the codec's edges.
  const pad = LOOP_PAD * RATE * 2;
  const out = new Float32Array(size + pad * 2);
  out.set(x.subarray(size - pad));
  out.set(x, pad);
  out.set(x.subarray(0, pad), pad + size);
  return out;
}

function pack() {
  mkdirSync(OUT, { recursive: true });
  if (!only.length) for (const f of readdirSync(OUT)) rmSync(`${OUT}/${f}`);
  const all = readdirSync(RAW);
  for (const [id, c] of Object.entries(cues)) {
    if (only.length && !only.includes(id)) continue;
    const takes = all.filter((f) => new RegExp(`^${id}-(${c.use?.join("|") ?? "\\d+"})\\.\\w+$`).test(f));
    const channels = c.loop ? 2 : 1;
    const got =
      c.make?.map((t) => mix(t, c.s, channels)) ?? takes.map((f) => samples(`${RAW}/${f}`, channels));
    const files = c.loop ? [loop(c, got)] : got.map((x) => single(c, x));
    files.forEach((x, i) => {
      const name = files.length > 1 ? `${id}-${i + 1}` : id;
      const is = loudness(x, channels);
      // A limiter may shave a few decibels off the peak, no more.
      const gain = Math.min((c.loop ? BED : SINGLE) - is, TOP + SHAVE - db(peak(x)));
      const level = `${c.loop ? "" : "highpass=f=35,"}volume=${gain.toFixed(2)}dB,alimiter=limit=${amp(TOP)}:attack=2:release=60:level=0`;
      const how = ["-af", level, "-c:a", "libopus", "-b:a", c.loop ? "112k" : "80k"];
      ff(["-y", ...raw(channels), "-i", "pipe:0", ...how, `${OUT}/${name}.webm`], bytes(x));
      const back = samples(`${OUT}/${name}.webm`, channels);
      console.log(
        name.padEnd(10),
        `${(back.length / channels / RATE).toFixed(3)} s`,
        `${loudness(back, channels).toFixed(1)} LUFS`,
        `peak ${db(peak(back)).toFixed(1)}`,
      );
    });
  }
}

if (mode === "render") await render();
else if (mode === "pack") pack();
else console.log(missing.map((j) => j.file).join("\n") || "Every take is here");
