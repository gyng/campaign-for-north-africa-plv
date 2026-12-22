# The Campaign for North Africa: Pasta la Vista Edition

A real-time strategy game about supply in the North African desert, 1940 to 1942. It runs in the browser, it is free, and the war fits in an evening instead of ten years. It is a fan project after [*The Campaign for North Africa*](https://en.wikipedia.org/wiki/The_Campaign_for_North_Africa), the famously unfinishable board game of 1979.

**[Play it now](https://gyng.github.io/campaign-for-north-africa-plv/)** · [Changelog](https://gyng.github.io/campaign-for-north-africa-plv/changelog.html) · [More games](https://games.awoo.party/)

![Counters and staff arrows on the map near Tobruk](docs/battle.webp)

It is a beta. It needs a computer with a mouse and a reasonable graphics card.

## The game

You command one side: the Axis, or the Commonwealth. The map is a table with NATO counters, miniature armies, and one coast road that everything depends on. You give orders to divisions, and their commanders do the rest.

- **Fuel, water, ammunition and food decide the war.** Trucks carry them from ports to dumps, and from dumps to units. A tank division out of fuel is a row of pillboxes.
- **Every step forward makes you weaker.** The longer the road behind you, the less arrives. The enemy falls back on its ports and gets stronger.
- **Your staff do the paperwork.** They place dumps, load ships and share out aircraft. Take over any of it, or hand your units to their commanders too, with one key.
- **You can see the sums.** Every fight shows why it goes the way it does, and "Under the hood" has every number in the war.

![The battle plan: fronts, trenches and arrows](docs/layers.webp)

### How to start

1. Open the game, choose **New campaign** and pick a side. The Axis attacks first, the Commonwealth has to hold.
2. Click a counter, then right-click where it should go. Shift and right-click adds a second stop.
3. Follow the list on the left. It teaches one thing at a time.
4. Press **F** to see your supply. If a unit gets a red ring, no dump can reach it.
5. Press **T** to let a commander, or your staff, take over what is open.

Space stops the clock. **?** lists every key. There is a setting for classic RTS keys, with attack on A.

### The war as it was

There are five campaigns, from Operation Compass in December 1940 to El Alamein in October 1942, three short skirmishes for one place each, and a tutorial of four minutes. The small **W** beside a unit, commander, tank, town or campaign opens its Wikipedia article. A small **i** beside something says where the game differs from the record, or where the record is not certain.

**Z** goes through the map layers. The first is the battle plan, with fronts, trenches and arrows. The next shows who holds what, and what changed hands in the last seven days. **P** turns the table into a paper map.

### Two players

Choose **Two players**, open a room, and send the link to a friend. You need no account. Either of you can pause, if you chose a pausable war. If somebody drops out, the war waits, and they can come back to the same link. There is chat, but no list of strangers.

Both computers know the whole war, so a determined cheat can see through the fog. Play with people you like.

### Let an AI play

The game has tools for AI models: look, forecast, order, supply, advance and new_war. A model sees what you would see, through the same fog, and gives the same orders.

- **In the browser.** The page offers its tools through [WebMCP](https://developer.chrome.com/docs/ai/webmcp), so an AI agent in the browser can play the war in front of you. WebMCP is still a trial in Chrome. To try it, turn on `chrome://flags/#enable-webmcp-testing`.
- **Without a screen.** An MCP server plays its own war. You need Node 24 and Rust, and a copy of this repository:

      npm install && npm run core
      claude mcp add north-afrika -- node /path/to/campaign-for-north-africa-plv/tools/mcp.mjs

The tools do not work in a war between two people.

## The board game behind it

*The Campaign for North Africa* was published by SPI in 1979 and designed by Richard Berg. It is famous for being almost impossible to finish. The box spoke of about 1,500 hours for ten players. The map is some three metres long, there are well over a thousand counters, and the rules track single aircraft and pilots, fuel that evaporates, and how worn out the trucks are.

Its best known rule gives Italian battalions an extra ration of water to boil their pasta. Berg later said that it was a joke. In this game the Italians still drink a little more.

The idea underneath was a serious one: the desert war was fought by quartermasters. This game keeps that idea and lets the computer do the sums. It takes ratings and the order of battle from the board game, and has its own rules, map and words. It is a fan project, with no connection to SPI or to anybody who holds its rights.

## The history

Italy attacked Egypt from Libya in September 1940. That December a much smaller British and Commonwealth force struck back in Operation Compass, and within two months it had destroyed the Italian 10th Army and taken all of Cyrenaica.

Germany sent Erwin Rommel with the first units of the Afrika Korps in February 1941. In March he attacked, against his orders, and drove the weakened Commonwealth back to the Egyptian border. The port of Tobruk held out behind him, with a mostly Australian garrison at first, for eight months. Without it, every litre of his fuel had to come by road from Benghazi or Tripoli.

Operation Crusader relieved Tobruk in late 1941. Rommel came back in 1942, broke the Gazala line and took Tobruk in June, then ran out of fuel and men at El Alamein, a hundred kilometres from Alexandria. The Eighth Army won there in November 1942, and the fighting in Africa ended in Tunisia in May 1943.

The front moved back and forth so far because of the road. Each army was strongest near its own ports and weakest just after it had won.

It was not an empty desert. Bedouin and other people of Libya and Egypt lived there, under an Italian colonial rule that had already killed tens of thousands of them, and Libyan Jews were sent to camps during these years. A game about trucks leaves all of that out, and it should be said.

Read on: [Western Desert campaign](https://en.wikipedia.org/wiki/Western_Desert_campaign), [Siege of Tobruk](https://en.wikipedia.org/wiki/Siege_of_Tobruk), [The Campaign for North Africa](https://en.wikipedia.org/wiki/The_Campaign_for_North_Africa).

## About the build

Rust compiled to WebAssembly for the war, TypeScript, React and three.js for the table, and a small Cloudflare worker for two players. No accounts, adverts or tracking. The game keeps your save in your own browser. [DEVELOPING.md](DEVELOPING.md) says how to run and change it.

Photographs of commanders and the flags come from Wikimedia Commons and other public archives, each named in the game under Credits. Voices and most sounds were made with ElevenLabs. The voices are synthetic and imitate nobody. The Axis flag is a variant without a swastika.

Found a bug? [Open an issue](https://github.com/gyng/campaign-for-north-africa-plv/issues).
