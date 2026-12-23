# Security of the two-player rooms

One person plays alone without a server. Two players meet in a room on Cloudflare: [`worker/index.ts`](worker/index.ts), with the messages in [`web/src/net/protocol.ts`](web/src/net/protocol.ts).

## What a room is trusted with

- It passes orders and chat between two pages, keeps the orders so that a dropped player can come back, and owns the clock. It knows no rules of the game.
- There are no accounts, and nothing secret is stored. The room code is the invitation: **whoever has the code can take the empty seat.**
- Everything goes through the room. The two pages never connect to each other, so **players cannot see each other's network address**, and there is no TURN server and no TURN key.
- Each page runs the whole war, so a changed page can see what fog should hide. Play with people you trust. Orders for the other side's units are refused by the sim on both pages.

## Limits

| What | Limit |
| --- | --- |
| Pages that may use the rooms | those in `ORIGINS`. This stops other web pages. It is not a login: a program can claim any origin |
| Opening and joining | 5 and 30 a minute for an address, counted in each Cloudflare location |
| Rooms in a day | 40 for an address, 300 for everybody |
| What counts as an address | the whole of IPv4, the first 64 bits of IPv6 |
| A message | 4 KB, checked field by field. One that makes no sense closes the line |
| Messages | 15 a second, 60 in a burst |
| Orders | 100 in a message, 100,000 for a side in a war |
| Chat | 200 letters, shown as plain text |

A room code is six random letters out of 31, about 890 million. A seat has its own 128-bit secret, kept in the tab and sent as a WebSocket subprotocol, never in an address.

## What is kept, and for how long

A room holds its setup, seat secrets, readiness and orders. It is deleted when nobody has been in it for about half an hour, and in any case after about a day. Chat is not stored. For the daily limit, addresses are kept as salted hashes that are replaced the next day. The Worker's logs are off.

## When something goes wrong

- **Too many rooms or messages:** lower the numbers at the top of `worker/index.ts` or the `ratelimits` in `wrangler.jsonc`, and deploy.
- **Shut the rooms:** set `ORIGINS` to an empty text and deploy. The game for one player goes on.
- **A new release** cuts every line for a moment. The pages call again, and the war goes on.
- **Found a hole?** Please open an issue that asks for a private way to report it, without the details.
