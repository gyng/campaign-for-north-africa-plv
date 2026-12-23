# Working on the game

What the game is: [README.md](README.md).

## Run it

You need Node 24, Rust with the `wasm32-unknown-unknown` target, and Chrome for the browser test.

    npm install
    npm run dev      # http://127.0.0.1:4280
    npm test         # rules, types, lint, and a war played in a real browser
    npm run build    # to dist/
    npm run sweep -- 24   # 24 wars, computer against computer

## Quick changes

- Edit the files in `data/` while the game runs. The new numbers are in the war you are playing in under a second.
- Edit `crates/sim`. It rebuilds and swaps in the same way, by playing your orders again from the start.
- `node tools/shots.mjs [name…]` takes pictures of the whole game into `.shots/`. `node tools/frozen.mjs` serves a built copy that no edit reloads, and `node tools/frames.mjs` measures frame times on one.
- `npm run sweep -- 24 supply.lift=12` tries a rule over many wars.
- `GENERAL=1:5 npm run sweep -- 24` gives side 1 another sort of general: its temper (steady, bold, careful) plus four times its skill (easy, normal, hard).

## Two players

- `worker/index.ts` is the room server, a Cloudflare Durable Object for each room. `web/src/net` is the page's half.
- Each page runs the whole war. The room owns the clock: ten times a second it puts the orders it has into a turn and sends that to both. The same orders in the same turns give the same war.
- `net/lockstep.ts` keeps a few turns in hand. How many follows from how unevenly they come, and the war runs a little faster or slower to get there.
- Own orders show at once and take effect when their turn comes, usually after 100 to 300 ms.
- Pages send a digest of the war once a second. If two differ, both play the orders again from the start.
- Somebody who drops out gets every order since, and catches up. The clock waits for them.
- A page knows the whole war, so somebody who changes their page can see through the fog. Play with people you trust.
- [SECURITY.md](SECURITY.md) has the limits of the rooms, what they keep, and what to do when something goes wrong. Change it together with the numbers in `worker/index.ts` and `wrangler.jsonc`.
- `VITE_ROOMS=http://127.0.0.1:8787 node tools/frozen.mjs 4297 tools/duel.mjs` plays two real browsers against each other through a local room, and breaks things on purpose. In development, run `npx wrangler dev --port 8787 --var ORIGINS:http://127.0.0.1:4280` beside the dev server. If it crashes when a room opens ("overflowed its stack"), its saved rooms are damaged: add `--persist-to` with an empty folder.

## AI players

- `web/src/agent/tools.ts` has the tools, over a `Session`. They answer in short text. A mistake says what to do instead.
- `web/src/agent/webmcp.ts` offers them to the browser. `tools/mcp.mjs` serves them over stdio, and adds `notes`, `save`, a `play` prompt, and a few facts (`state`) for programs in the `_meta` of every answer. They are not structured content, because some clients then drop the text. Node runs the TypeScript as it is.
- `node tools/agent.mjs` plays a few days through the server and checks the answers.
- Time moves only with `advance` in the server. In the page the clock runs as well, unless it is paused.

## Release

`npm run pictures` retakes the pictures in `docs/` from a fixed war. Look at them and commit them with every new version: `npm run release` stops when they show an older one.

`npm run release` builds `dist/` with its changelog page, `meta.json` and preview. Pushing to `main` publishes it to GitHub Pages. `npm run deploy` publishes the copy on games.awoo.party and the rooms with it. Do both, because two players need the same rules.

## Where things are

- `data/` holds every number. `rules.toml`, `text.toml` and `rulesets.toml` are for all wars. Each folder is a theatre: a country with its own map, units and campaigns. Its files can change any common number by naming the same table.
- `crates/sim/src/data/mod.rs` lists the theatres. New ones go last, because a save knows a campaign by its place. A campaign of the kind `draft` shows in no menu.
- `[scenario]` in `rules.toml` has what only a war of many months needs: units that are sent away, new tanks, lost divisions that are formed again, and a computer that stops to build up. It is all off unless a campaign turns it on, as `africa/full.toml` does. `cna front 8 scenario=full` shows how far east the front is as such a war goes on.
- A page is built for one theatre. `web/src/sim/travel.ts` loads the page again for a war in another one.
- `lines.rs` keeps the searches behind the supply lines and mends them, because a long war needs them tens of thousands of times. Its test compares them with new ones.
- `crates/sim` is the war itself. The same seed and orders always give the same war, which is also how saves work. `command.rs` is all a player can do, `view.rs` is all a player can see, `staff.rs` does the drudge work, and `brain.rs` is the computer's general.
- `crates/wasm` is the thin layer for the browser, and `crates/cli` plays wars without one.
- `web/src/sim` talks to the sim, `render` draws the table, `ui` is React over it, `input` is mouse and keys, `audio` is sound.
- `look` in a theatre's `theatre.toml` picks a row of `COUNTRY` in `web/src/data/look.ts`: soils, fields, woods, houses and seasons. `render/land/rivers.ts` turns rows of river hexes into water with bridges, and `render/plants.ts` plants the trees.
- `web/src/data` has the words, the colours, the sound cues and the changelog.
- `web/src/data/wiki.ts` has the Wikipedia articles. `node tools/wiki.mjs` asks Wikipedia whether they are all still there.
- `art/sfx/cues.json` says how each sound was made. `node tools/sfx.mjs` lists missing ones. Rendering needs `ELEVENLABS_API_KEY`.

## Rules for the code

- No clock, no `Math.random` and no hash-map order in `crates/sim`.
- The page never changes the war except by a command.
- Colours on the map live in `web/src/data/look.ts`, those of the panels in `web/src/ui/tokens.css`.
- Words the player reads live in `web/src/data`.
