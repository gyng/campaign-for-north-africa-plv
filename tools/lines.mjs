// How the war runs over bad lines, without a browser: `node tools/lines.mjs`. A made-up clock and a made-up line.
import { Lockstep } from "../web/src/net/lockstep.ts";
import { TURN } from "../web/src/net/protocol.ts";

const LINES = {
  "good line": () => 20 + Math.random() * 8,
  "across an ocean": () => 90 + Math.random() * 30,
  phone: () => 60 + Math.random() * 130,
  "now and then a stall": () => (Math.random() < 0.01 ? 600 : 30 + Math.random() * 20),
};
let now = 0;
performance.now = () => now;
const FRAME = 1000 / 60;
let wrong = 0;
for (const [name, trip] of Object.entries(LINES)) {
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
  const ok = share < 6 && mid < 500;
  if (!ok) wrong++;
  console.log(
    `${ok ? "ok  " : "FAIL"} ${name}: order takes ${mid} ms, 95% under ${high} ms, stands still ${share.toFixed(2)}% of the time`,
  );
}
process.exit(wrong ? 1 : 0);
