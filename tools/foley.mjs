// Sounds that are put together from takes that we have and from noise: the `make` of a cue in art/sfx/cues.json.
// `make` is a list of takes, and a take is a list of parts laid over each other. A part has
//   use     a take in art/sfx/raw, such as "mg-1", or
//   src     a source of ffmpeg, such as "anoisesrc=c=pink:d=0.3:seed=4"
//   rate    how fast it plays: 0.5 is an octave lower and twice as long
//   af      filters of ffmpeg
//   env     how loud it is on the way, as [seconds, decibels] with straight lines between them
//   at      the seconds at which it plays, or `every` so many seconds, each up to `jitter` seconds late
//   gain    decibels, `vary` how many fewer each time at random, and `wide` how far left and right, 0 to 1
// The same recipe always gives the same sound. What repeats evenly in a loop has to fit into its length less half a second,
// because `sfx.mjs` fades that much of the end into the start.
import { readdirSync } from "node:fs";
import { RATE, amp, bytes, ff, raw, samples } from "./audio.mjs";

const RAW = "art/sfx/raw";
/** Numbers from 0 to 1 that look random and are the same each time. */
function dice(seed) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const from = (name) => {
  const file = readdirSync(RAW).find((f) => f.startsWith(`${name}.`) && !f.endsWith(".asked"));
  if (!file) throw Error(`No take ${name} in ${RAW}`);
  return samples(`${RAW}/${file}`, 1);
};
const source = (graph) => {
  const { stdout } = ff(["-loglevel", "error", "-f", "lavfi", "-i", graph, ...raw(1), "pipe:1"]);
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
};
function filtered(x, chain) {
  const { stdout } = ff(
    ["-loglevel", "error", ...raw(1), "-i", "pipe:0", "-af", chain, ...raw(1), "pipe:1"],
    bytes(x),
  );
  return new Float32Array(stdout.buffer.slice(stdout.byteOffset, stdout.byteOffset + stdout.length));
}
function shaped(x, env) {
  let k = 0;
  return x.map((v, i) => {
    const t = i / RATE;
    while (k < env.length - 2 && t > env[k + 1][0]) k++;
    const [[a, p], [b, q]] = [env[k], env[k + 1]];
    return v * amp(p + (q - p) * Math.min(Math.max((t - a) / (b - a), 0), 1));
  });
}
/** One take: `seconds` of samples in one or two channels. */
export function mix(parts, seconds, channels) {
  const size = Math.round(seconds * RATE);
  const out = new Float32Array(size * channels);
  parts.forEach((p, n) => {
    const roll = dice(n * 977 + 11);
    const speed = p.rate ? `asetrate=${Math.round(RATE * p.rate)},aresample=${RATE}` : null;
    const chain = [speed, p.af].filter(Boolean).join(",");
    let x = p.use ? from(p.use) : source(p.src);
    if (chain) x = filtered(x, chain);
    if (p.env) x = shaped(x, p.env);
    const times =
      p.at ?? (p.every ? Array.from({ length: Math.ceil(seconds / p.every) }, (_, i) => i * p.every) : [0]);
    for (const at of times) {
      const start = Math.round((at + roll() * (p.jitter ?? 0)) * RATE);
      const loud = amp((p.gain ?? 0) - roll() * (p.vary ?? 0));
      const side = (roll() * 2 - 1) * (p.wide ?? 0);
      for (let i = 0; i < x.length && start + i < size; i++)
        for (let c = 0; c < channels; c++)
          out[(start + i) * channels + c] += x[i] * loud * (channels > 1 ? 1 + (c ? side : -side) : 1);
    }
  });
  return out;
}
