// The advice in every manner of talking: nothing is missing, nothing is longer than the plain words, and everybody has a voice.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PEOPLE_IN, TAKEN_OVER, VOICE_OF } from "../../web/src/data/made/people.ts";
import { VOICES } from "../../web/src/data/made/voices.ts";
import { line, lineOf } from "../../web/src/data/voices.ts";

const KINDS = Object.keys(VOICES.staff);
const holes = (text) => (text.match(/\{\w+\}/g) ?? []).toSorted().join(" ");
/** Those that another text follows are short, and may be a few letters longer. */
const SPARE = { low: 5, none: 5, idle: 5 };
/** The shortest of the rest. What plans.toml says in its place is longer. */
const QUIET = 12;
const LONGEST = 118;

test("every voice has every line, with the same names in it and no longer than the plain one", () => {
  for (const [voice, { like, ...lines }] of Object.entries(VOICES)) {
    if (like) assert.ok(VOICES[like] && !VOICES[like].like, `${voice} is like ${like}`);
    else if (voice !== "staff") assert.deepEqual(Object.keys(lines), KINDS, voice);
    for (const kind of Object.keys(lines)) assert.ok(KINDS.includes(kind), `${voice}: nothing says ${kind}`);
    for (const kind of KINDS) {
      const [text, plain] = [lineOf(voice, kind), VOICES.staff[kind]];
      const at = `${voice}, ${kind}: ${text}`;
      assert.equal(holes(text), holes(plain), at);
      assert.ok(
        text.length <= Math.min(plain.length + (SPARE[kind] ?? (kind === "calm" ? QUIET : 0)), LONGEST),
        `${text.length} ${at}`,
      );
      assert.match(text, /^[A-Z{].*\.$/, at);
      const most = kind in SPARE ? 1 : 2;
      assert.ok(text.split(/\.(?: |$)/).length - 1 <= most, `too many sentences in ${at}`);
      assert.doesNotMatch(text, /[!\u2013\u2014]/, at);
    }
  }
});

test("everybody who leads a side has a voice, and a source if it is not the plain one", () => {
  const leads = (wars) =>
    Object.values(wars).flatMap((w) => [w.axis, w.commonwealth, w.leader].flat().filter((p) => p?.name));
  for (const { name } of [...leads(PEOPLE_IN), ...leads(TAKEN_OVER)])
    assert.ok(VOICE_OF[name], `${name} has no line under [voice] in people.toml`);
  for (const [name, { voice, after, link }] of Object.entries(VOICE_OF)) {
    assert.ok(VOICES[voice], `${name}: there is no voice ${voice}`);
    assert.equal(voice === "staff", !after, `${name}: ${voice} after ${after}`);
    if (after) assert.match(link, /^https:\/\//, name);
  }
});

test("the names are filled in, and nobody in particular talks plainly", () => {
  const unit = "{12}";
  assert.equal(line("Archibald Wavell", "alone", { unit }), VOICES.wavell.alone.replace("{unit}", unit));
  assert.equal(line(undefined, "calm"), VOICES.staff.calm);
});
