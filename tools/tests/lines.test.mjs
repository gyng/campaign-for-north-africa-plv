// How long an order takes and how often the war stands still, over lines of several kinds. The clock is made up.
import assert from "node:assert/strict";
import { test } from "node:test";
import { Lockstep } from "../../web/src/net/lockstep.ts";
import { TURN } from "../../web/src/net/protocol.ts";

/** The same luck each time. */
let luck = 1;
const roll = () => (luck = (luck * 48271) % 2147483647) / 2147483647;

const LINES = {
  "good line": () => 20 + roll() * 8,
  "across an ocean": () => 90 + roll() * 30,
  phone: () => 60 + roll() * 130,
  "now and then a stall": () => (roll() < 0.01 ? 600 : 30 + roll() * 20),
};
let now = 0;
performance.now = () => now;
const FRAME = 1000 / 60;
for (const [name, trip] of Object.entries(LINES))
  test(name, async (t) => {
    now = 0;
    const mail = [];
    const queue = [];
    const lags = [];
    let given = 0;
    // Messages stay in order, as they do on a socket.
    const post = (box, ms, m) => box.push({ at: Math.max(now + ms, box.at(-1)?.at ?? 0), m });
    const up = [];
    const link = new Lockstep(0, { order: (_, c) => post(up, trip(), c), at: () => {}, digest: () => 0 });
    let [n, next, spent, still] = [0, TURN, 0, 0];
    for (let frame = 0; frame < 60 * 180; frame++) {
      now += FRAME;
      while (up[0]?.at <= now) queue.push(...up.shift().m);
      for (; next <= now; next += TURN) post(mail, trip(), [n++, queue.splice(0).map((o) => [0, ...o])]);
      while (mail[0]?.at <= now) link.hear(...mail.shift().m);
      if (frame % 90 === 0) {
        link.order([1, frame, 0]);
        given = now;
        // An order leaves when the page is done with what it is doing.
        await Promise.resolve();
      }
      spent += FRAME * link.rate;
      while (spent >= TURN) {
        const orders = link.take();
        if (!orders) {
          spent = TURN;
          if (now > 10_000) still += FRAME;
          break;
        }
        spent -= TURN;
        if (orders.length) {
          link.settle();
          lags.push(now - given);
        }
      }
    }
    lags.sort((a, b) => a - b);
    const [mid, high] = [0.5, 0.95].map((q) => Math.round(lags[Math.floor(lags.length * q)]));
    const share = (still / (now - 10_000)) * 100;
    t.diagnostic(
      `an order takes ${mid} ms, 95% under ${high} ms, and the war stands still ${share.toFixed(2)}% of the time`,
    );
    assert.ok(share < 6 && mid < 500, `${mid} ms, ${share}%`);
  });
