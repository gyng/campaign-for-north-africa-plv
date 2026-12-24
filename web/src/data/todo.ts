// The words of the to-do list, and what each side of each campaign is asked to do. `ui/steps.ts` decides when.
type Say = readonly [title: string, how: string];
export const CHAINS = {
  first: { title: "First orders", why: "" },
  advance: { title: "Advance", why: "" },
  hold: { title: "Hold", why: "" },
  relief: { title: "Fight back", why: "Fresh units are on their way" },
  supply: { title: "Feed the army", why: "Units far from a dump stop" },
  lead: { title: "Command less", why: "Let others do the small moves" },
  split: { title: "Split a division", why: "A battlegroup can go around" },
  air: { title: "Use the aircraft", why: "Six jobs, and never enough wings" },
} as const;

export const TODO = {
  pick: ["Pick a division", "Click its counter on the map or below."],
  move: ["Send it somewhere", "Right-click the map. The arrow shows the way it takes."],
  several: ["Pick two or more", "Drag a box around them, or double-click one for all of its kind."],
  back: ["Pull back to {}", "Your forward units are too weak to stand. Right-click {}."],

  take: ["Take {}", "Send several units at once. Together they hit harder."],
  gather: ["Bring three units to {}", "Keep them close and let them fill up before you attack."],

  fort: ["Put two units in {}", "In a town they are hard to drive out."],
  stance: ["Tell the garrison to hold", "Pick it and press Hold. It will not fall back."],
  watchful: ["Keep a unit at {}", "It sees who comes."],
  gatherFront: ["Bring two units to {}", "New units come from the rear, so this takes some days."],
  retake: ["Take a town back", "Pick a weak one, with two units against one."],

  supply: ["Look at your supply", "Press F. Arcs are truck routes. A red ring is a unit no dump can reach."],
  dump: ["Look into a dump", "Click one of the boxes on the map."],
  priority: [
    "Put a dump first",
    "Press First on the one nearest the fighting. Trucks go there before others.",
  ],
  ships: ["See what is on the ships", "Press V. The staff choose the cargo until you do."],

  delegate: ["Delegate a unit", "Pick one and press T. Its commander gives the orders until you do."],
  queue: ["Give a second stop", "Shift and right-click adds a place to go after the first."],
  group: ["Keep a group", "Pick several and press Ctrl and a number. That number picks them again."],

  detach: ["Send off part of a division", "Pick a division and open the fork button."],
  around: ["Move the battlegroup", "Send it round behind the enemy, to cut the road."],
  join: ["Bring it home", "Pick it and press J. It rejoins its division."],

  air: ["Look at your aircraft", "Press B. Hover over a job to see what it does."],
  wing: ["Move a wing to Roads", "Take one from another job. It hunts enemy trucks."],

  goal: ["", ""],
} as const satisfies Record<string, Say>;

export const TROUBLE = {
  rest: "Halt it away from the enemy. Below -26 cohesion it breaks.",
  wait: "A dump is in reach. Keep it still while it fills up.",
  dry: "No dump reaches it. Take it back towards",
  retake: ["Take {} back", "You need it on the last day, {}."],
} as const;
/** Said of a town, for `take`. */
export const TOWNS: Partial<Record<string, string>> = {
  brega: "Right-click the town with several units. Together they hit harder.",
  agedabia: "Follow the coast road, where trucks can keep up.",
  benghazi: "Its port brings supplies nearer the front.",
  mechili: "The desert track there is the short way across the bulge.",
  tobruk: "Use everyone at once. Its forts wear small attacks down.",
  bardia: "It is a port, and it guards the road between Egypt and Tobruk.",
  barrani: "The enemy sits in camps around it. Go in between them.",
  capuzzo: "It guards the road up from Sollum.",
  hacheim: "It is the south end of the line. Past it the desert is open.",
  gazala: "Whoever holds it holds the coast road.",
  adem: "The tracks to Tobruk meet here.",
  gambut: "It lies on the enemy's supply road.",
  fuka: "Take it, and the enemy must leave the road.",
  valkenswaard: "The only road north runs through it.",
  eindhoven: "Paratroops are close by, on the far side.",
  son: "The road crosses the Wilhelmina Canal here.",
  veghel: "Two bridges and the middle of the road. Whoever holds it can cut it.",
  grave: "Its bridge over the Maas is the longest on the way.",
  nijmegen: "The bridges over the Waal are the last but one.",
  arnhem: "The last bridge, over the Rhine.",
  matang: "Its guns close the river. Nothing sails past until it falls.",
  hukow: "It stands where Lake Poyang meets the river.",
  kiukiang: "The best port on the way. Whole divisions can live from it.",
  tienkiachen: "The river is only 600 metres wide here, and forts look down on it.",
  hankow: "Come from the river and from the north at once.",
  wuchang: "It lies across the river from Hankow. A ferry joins them.",
  matruh: "The railway ends here. It brings far more than trucks can.",
  jitra: "Two brigades dug in across the road. Come at them from both sides.",
  alorstar: "Its dumps feed whoever takes them.",
  kampar: "Hills beside the road make this the best place to defend in the north.",
  slim: "The road narrows between jungle and rubber. Tanks have to stay on it.",
  lumpur: "The largest stores in the country lie here, on the railway.",
  muar: "The coast road goes round the main line here.",
  johore: "From here one causeway leads to the island.",
  singapore: "Vehicles need the causeway. Infantry can cross the strait beside it.",
  kuantan: "The only road between the two coasts ends here.",
  minsk: "Go round it from both sides. Whoever is shut in gives up after two or three stages.",
  smolensk: "It stands between two rivers, on the road and the railway to Moscow.",
  vyazma: "Two roads and two railways meet here, half way from Smolensk to Moscow.",
  halifax:
    "The Royal Navy and everything from Britain come in here. Land west of it and march on it from behind.",
  montreal: "All roads and railways of the country meet here, and the bridges over the St Lawrence.",
  quebec: "Old walls on a high rock. Come from the south shore and over the great bridge at once.",
  niagara: "The power stations are here, and the river is in the way.",
  stjohns: "It guards the short road from Lake Champlain to Montreal.",
  sherbrooke: "The railway to the sea at Portland runs through it.",
  moncton: "The railway from Halifax to the rest of Canada runs through it.",
  truro: "Whoever holds it has shut the door of Halifax.",
  toronto: "The largest stores of Ontario lie here.",
  plattsburg: "Only one regiment guards it, and the road south goes past it.",
  kagoshima: "The best port of the south, at the head of the bay. Come at it from Ijuin and from Kajiki.",
  shibushi: "Its port is small, and full of wrecks, but better than an open beach.",
  kanoya: "The largest airfield of the south lies here, on open upland.",
  miyakonojo: "All the roads between the three beaches meet here.",
  sendai: "Behind it the west coast is only a narrow road.",
  tsuno: "The east coast is narrow here. A few men can hold it against the north.",
  moscow: "Everybody at once, and before the mud or after it.",
  tula: "It guards Moscow from the south.",
  kalinin: "It lies on the Volga, north-west of Moscow.",
};

/** What one side is asked to do. Towns are keys of the map. */
export type Plan = {
  /** The town that decides the campaign. */
  key: string;
  /** The last of the first orders: a town to take, or one to pull back to. */
  first?: readonly ["take" | "back", town: string];
  /** Towns to take, in order. */
  advance?: { title: string; why: string; towns: readonly string[] };
  hold?: { title: string; why: string; watch?: string };
  /** Said while units stand idle early on. */
  hurry?: string;
  calm: string;
};
export type Phase = Plan & { from: number };
const PAIRS = "Keep units in pairs. Two that attack together do far more than one after the other.";
const TOBRUK = { title: "Hold Tobruk", why: "Its forts are worth a division" };
/** Both sides want the same place. */
const both = (key: string, name: string): readonly [Plan, Plan] => {
  const plan: Plan = {
    key,
    first: ["take", key],
    advance: { title: `Take ${name}`, why: "Whoever holds it at the end wins", towns: [key] },
    hold: { title: `Hold ${name}`, why: "Whoever holds it at the end wins" },
    hurry: "The place is worth more than anything round it. Be there first.",
    calm: PAIRS,
  };
  return [plan, plan];
};
/** By scenario, the Axis first. One that is not here gets no plan. */
export const PLANS: Partial<Record<string, readonly [Plan, Plan]>> = {
  race: [
    {
      key: "tobruk",
      first: ["take", "brega"],
      advance: {
        title: "Advance on Tobruk",
        why: "Port by port along the coast",
        towns: ["agedabia", "benghazi", "mechili", "tobruk", "bardia"],
      },
      hurry: "The enemy is weakest now, before fresh brigades arrive.",
      calm: PAIRS,
    },
    {
      key: "tobruk",
      first: ["back", "tobruk"],
      hold: { ...TOBRUK, watch: "sollum" },
      calm: "Trade ground for time. Each week the ships bring you more than they bring the enemy.",
    },
  ],
  compass: [
    {
      key: "tobruk",
      first: ["back", "bardia"],
      hold: { ...TOBRUK, watch: "sollum" },
      calm: "Most of your divisions walk. Pull them back early, before tanks get behind them.",
    },
    {
      key: "tobruk",
      first: ["take", "barrani"],
      advance: {
        title: "Drive on Tobruk",
        why: "Camp by camp, then port by port",
        towns: ["barrani", "capuzzo", "bardia", "tobruk", "derna", "benghazi"],
      },
      hurry: "The camps are too far apart to help each other. Take them one at a time.",
      calm: "You are few. Put everyone on one camp or town, then rest and refill before the next.",
    },
  ],
  crusader: [
    {
      key: "tobruk",
      advance: { title: "Take Tobruk", why: "Before the enemy tanks reach it", towns: ["tobruk"] },
      calm: "The enemy comes in separate brigades. Meet each one with both panzer divisions.",
    },
    {
      key: "tobruk",
      first: ["take", "gubi"],
      advance: {
        title: "Relieve Tobruk",
        why: "Meet the garrison at El Adem",
        towns: ["gubi", "gambut", "adem", "capuzzo", "bardia"],
      },
      hold: { ...TOBRUK, watch: "sollum" },
      hurry: "Tobruk cannot wait. Move while the enemy tanks are still spread out.",
      calm: "Keep your armoured brigades together. One at a time, they lose.",
    },
  ],
  gazala: [
    {
      key: "tobruk",
      first: ["take", "hacheim"],
      advance: {
        title: "Round the line to Tobruk",
        why: "South past Bir Hacheim, then north",
        towns: ["hacheim", "adem", "gazala", "tobruk", "bardia"],
      },
      hurry: "The enemy's reserves are still on the road. Strike before they come.",
      calm: PAIRS,
    },
    {
      key: "tobruk",
      first: ["back", "adem"],
      hold: { ...TOBRUK, watch: "hacheim" },
      calm: "The enemy's trucks have a long way round. Go for them, and the tanks stop.",
    },
  ],
  alamein: [
    {
      key: "tobruk",
      first: ["back", "fuka"],
      hold: { ...TOBRUK, watch: "sollum" },
      calm: "You are outnumbered, but you can be slow to lose. Fall back a town at a time.",
    },
    {
      key: "tobruk",
      first: ["take", "fuka"],
      advance: {
        title: "Chase them out of Egypt",
        why: "Break the line, then do not stop",
        towns: ["fuka", "matruh", "barrani", "bardia", "tobruk", "benghazi"],
      },
      hurry: "Mass your guns and tanks on one part of the line. Once it breaks, all of it goes.",
      calm: "Every day you wait lets more of the enemy get away.",
    },
  ],
  garden: [
    {
      key: "arnhem",
      advance: {
        title: "Cut the road",
        why: "Everything the Allies have comes up it",
        towns: ["veghel", "son", "grave"],
      },
      hold: { title: "Hold Arnhem", why: "Without its bridge the road leads nowhere", watch: "elst" },
      hurry: "The airborne troops have little to shoot with. Attack before the road reaches them.",
      calm: "You cannot be strong everywhere. Hit the road where nobody stands, and their tanks run dry.",
    },
    {
      key: "arnhem",
      first: ["take", "valkenswaard"],
      advance: {
        title: "Up the road to Arnhem",
        why: "Bridge by bridge",
        towns: ["valkenswaard", "eindhoven", "son", "veghel", "grave", "nijmegen", "elst", "arnhem"],
      },
      hold: { title: "Hold the road", why: "One gap in it stops everybody in front", watch: "veghel" },
      hurry:
        "Start up the road by way of Valkenswaard: the men at Arnhem have food and shells for two or three days.",
      calm: "Leave somebody in every town behind you. The enemy comes at the road from both sides.",
    },
  ],
  wuhan: [
    {
      key: "hankow",
      first: ["take", "matang"],
      advance: {
        title: "Up the river to Hankow",
        why: "Ships follow you from port to port",
        towns: ["matang", "hukow", "kiukiang", "tienkiachen", "hankow", "wuchang"],
      },
      hurry: "The rest of your army is still on its way, but the river forts are weakest now.",
      calm: "Ships stop at the first river town that the enemy holds. Clear the banks before you go on.",
    },
    {
      key: "hankow",
      first: ["back", "taihu"],
      hold: { title: "Hold Hankow", why: "The capital in all but name", watch: "sinyang" },
      calm: "You have many armies and few guns. Fight in the hills and the river forts, not in the open.",
    },
  ],
  barbarossa: [
    {
      key: "moscow",
      first: ["take", "brest"],
      advance: {
        title: "Drive on Moscow",
        why: "One leap to each railway town, then let the trains catch up",
        towns: ["minsk", "vitebsk", "smolensk", "vyazma", "tula", "moscow"],
      },
      hurry: "The armies in the west have orders to stand. Go round them now, before they march away.",
      calm: "Trains run only on the railway that has been relaid behind you. Do not go far beyond it.",
    },
    {
      key: "moscow",
      first: ["back", "minsk"],
      hold: { title: "Hold Moscow", why: "All the railways of the country meet there", watch: "smolensk" },
      calm: "A new army arrives almost every week. Give up ground before you let one be surrounded.",
    },
  ],
  olympic: [
    {
      key: "kagoshima",
      first: ["take", "shibushi"],
      advance: {
        title: "From the beaches to the bay",
        why: "Three corps, each alone until the roads join them",
        towns: ["shibushi", "kanoya", "miyakonojo", "kokubu", "sendai", "kagoshima", "tsuno"],
      },
      hold: { title: "Hold Kagoshima", why: "Without its port you live off the beaches", watch: "sendai" },
      hurry: "The enemy's best divisions are still on the road. Get off the beaches before they arrive.",
      calm: "In a storm nothing lands. Let your dumps fill in fair weather, and do not attack on empty ones.",
    },
    {
      key: "kagoshima",
      first: ["back", "miyakonojo"],
      hold: { title: "Hold Kagoshima", why: "The Americans need its port", watch: "kokubu" },
      calm: "You have shells in the hills and hardly any fuel. Strike one beach with everything, best in bad weather.",
    },
  ],
  red: [
    {
      key: "montreal",
      first: ["take", "halifax"],
      advance: {
        title: "Halifax first, then the river",
        why: "The plan says so: without Halifax no help comes from Britain",
        towns: ["halifax", "niagara", "stjohns", "montreal", "quebec", "sherbrooke", "toronto"],
      },
      hold: { title: "Hold Halifax", why: "British divisions are at sea", watch: "truro" },
      hurry: "Canada calls up more militia every week. What stands idle now will meet it later.",
      calm: "The National Guard comes in all summer. Wait for a second division before you attack a city.",
    },
    {
      key: "montreal",
      first: ["take", "plattsburg"],
      hold: { title: "Hold Montreal", why: "All the railways of the country meet there", watch: "stjohns" },
      hurry: "The militia is still putting on its boots. A raid over the border now buys it a week.",
      calm: "You cannot win across the border. Raid, fall back to the rivers, and wait for November.",
    },
  ],
  imphal: [
    {
      key: "imphal",
      first: ["take", "tiddim"],
      advance: {
        title: "March on Imphal",
        why: "You have food for three weeks. After that, live on what you capture",
        towns: ["tiddim", "tamu", "kohima", "bishenpur", "palel", "imphal"],
      },
      hold: { title: "Keep the road cut", why: "At Kohima, or anywhere north of Imphal", watch: "kohima" },
      hurry:
        "Kohima has a small garrison and a large dump. Get there before a division comes up from Dimapur.",
      calm: "Little comes over the tracks, and nothing comes by air. Go for towns with dumps, and do not wait.",
    },
    {
      key: "imphal",
      first: ["back", "tiddim"],
      hold: { title: "Hold Imphal", why: "Its airfields feed you when the road is cut", watch: "kohima" },
      calm: "Pull back to the plain and let them come. Their food runs out in April, and yours is flown in.",
    },
  ],
  korea: [
    {
      key: "seoul",
      first: ["take", "seoul"],
      advance: {
        title: "March on Pusan",
        why: "The enemy grows with every week, and his ships land there",
        towns: ["uijongbu", "seoul", "suwon", "chonan", "taejon", "kimchon", "waegwan", "taegu", "pusan"],
      },
      hold: {
        title: "Guard Inchon and Seoul",
        why: "The enemy can land behind you from August",
        watch: "inchon",
      },
      hurry: "Most of the American divisions are still at sea. Go on before they stand at the Naktong.",
      calm: "If you cannot get to Pusan, dig in on the Han. If the enemy goes north of Pyongyang, China sends its armies.",
    },
    {
      key: "seoul",
      first: ["back", "suwon"],
      advance: {
        title: "Win back the country",
        why: "Pyongyang decides whether it ends as a draw",
        towns: ["taejon", "inchon", "suwon", "seoul", "kaesong", "pyongyang"],
      },
      hold: { title: "Hold Pusan", why: "All that you have lands there", watch: "taegu" },
      calm: "Units in a port can go by ship. Order them to a beach such as Inchon, and they land behind the front.",
    },
  ],
  vietnam: [
    {
      key: "quangtri",
      first: ["take", "dongha"],
      advance: {
        title: "Quang Tri, then a city",
        why: "Hue, Kontum or An Loc decides how well it ends",
        towns: ["giolinh", "carroll", "dongha", "quangtri", "locninh", "tancanh", "anloc", "kontum", "hue"],
      },
      hold: {
        title: "Keep Quang Tri",
        why: "The enemy comes back for it from the end of June",
        watch: "mychanh",
      },
      hurry:
        "The enemy's reserves are far away. From the second week of May bombs and mines cut your supplies by half.",
      calm: "Bring up shells before you attack a town again. Tanks alone do not take one.",
    },
    {
      key: "quangtri",
      first: ["back", "quangtri"],
      advance: {
        title: "Win back Quang Tri",
        why: "It decides whether the North keeps what it won",
        towns: ["mychanh", "quangtri", "dongha"],
      },
      hold: { title: "Hold Hue, Kontum and An Loc", why: "Two of them lost is a defeat", watch: "hue" },
      calm: "Your airborne troops, marines and rangers can go from front to front. Send them where a city is about to fall.",
    },
  ],
  winter: [
    {
      key: "viipuri",
      first: ["take", "terijoki"],
      advance: {
        title: "Through the Isthmus",
        why: "Viipuri decides the war",
        towns: ["terijoki", "kivennapa", "muolaa", "summa", "kamara", "tali", "viipuri"],
      },
      hurry:
        "The peace comes on 13 March. The fresh divisions of January and February are for the last push.",
      calm: "In the forest your divisions live off one road each. If somebody cuts it, turn back and open it before you go on.",
    },
    {
      key: "viipuri",
      first: ["back", "summa"],
      hold: { title: "Hold Viipuri", why: "On 13 March there is peace", watch: "summa" },
      calm: "On skis you can go round through the woods. Cut the road behind a column, and hunger does the rest. Spare your men on the Isthmus.",
    },
  ],
  mechili: both("mechili", "Mechili"),
  passes: both("capuzzo", "Fort Capuzzo"),
  derna: both("derna", "Derna"),
  singapore: [
    {
      key: "singapore",
      first: ["take", "jitra"],
      advance: {
        title: "Down the west coast",
        why: "One road, and little time",
        towns: ["jitra", "alorstar", "ipoh", "kampar", "slim", "lumpur", "muar", "johore", "singapore"],
      },
      hurry: "The enemy's convoys are at sea. Every week brings another brigade to Singapore.",
      calm: "Your infantry rides bicycles and can walk through jungle. Hold them on the road, and go round.",
    },
    {
      key: "singapore",
      first: ["back", "kampar"],
      hold: { title: "Hold Singapore", why: "It decides the war here", watch: "kampar" },
      calm: "Your brigades need the road. Do not let anybody get behind them. Fall back a town at a time, and gain days.",
    },
  ],
};
const PORTS = "Port by port along the coast";
/** Plans that change with the war, by scenario as above: the stage from which each one holds. */
export const PHASES: Partial<Record<string, readonly [Phase[], Phase[]]>> = {
  full: [
    [
      {
        from: 0,
        key: "tobruk",
        first: ["take", "sollum"],
        advance: {
          title: "Into Egypt",
          why: "The enemy has few men there yet",
          towns: ["sollum", "barrani", "matruh"],
        },
        hold: { ...TOBRUK, watch: "bardia" },
        hurry: "This is the weakest the enemy will ever be. Go, but stop where your trucks can still follow.",
        calm: "Most of your divisions walk. Do not leave them in camps where tanks can drive round them.",
      },
      {
        from: 32,
        key: "tobruk",
        hold: { ...TOBRUK, watch: "sollum" },
        calm: "Rommel lands in February 1941. Until then, keep the ports and keep the army in one piece.",
      },
      {
        from: 63,
        key: "tobruk",
        advance: {
          title: "Back to Tobruk",
          why: PORTS,
          towns: ["agedabia", "benghazi", "mechili", "tobruk", "bardia"],
        },
        hold: { ...TOBRUK, watch: "sollum" },
        calm: "German divisions come until June. When the drive runs dry, stop and let the ships catch up.",
      },
      {
        from: 200,
        key: "tobruk",
        advance: {
          title: "Bardia, and into Egypt",
          why: "Before the Americans' tanks are there in numbers",
          towns: ["gazala", "tobruk", "bardia", "matruh"],
        },
        hold: { ...TOBRUK, watch: "sollum" },
        calm: "Long guns arrive in the spring of 1942, and Shermans on the other side in the summer. The time between is yours.",
      },
      {
        from: 285,
        key: "tobruk",
        hold: { title: "Hold Tobruk and Bardia", why: "Both on the last day is a victory", watch: "sollum" },
        calm: "The enemy grows faster than you now. Only the last day counts, so spend ground slowly.",
      },
    ],
    [
      {
        from: 0,
        key: "matruh",
        first: ["back", "matruh"],
        hold: { title: "Hold Mersa Matruh", why: "The railway ends there", watch: "barrani" },
        calm: "You have two good divisions and a railway. Let the enemy come to you, away from his ports.",
      },
      {
        from: 24,
        key: "tobruk",
        advance: { title: "Drive on Tobruk", why: PORTS, towns: ["barrani", "bardia", "tobruk", "benghazi"] },
        hold: { ...TOBRUK, watch: "sollum" },
        calm: "Greece will take half your army in March 1941. What you want from Libya, take before that.",
      },
      {
        from: 63,
        key: "tobruk",
        hold: { ...TOBRUK, watch: "sollum" },
        calm: "Germans are landing at Tripoli and your best divisions are leaving. Trade ground for time, but keep Tobruk.",
      },
      {
        from: 140,
        key: "tobruk",
        advance: {
          title: "Take Cyrenaica back",
          why: "Keep the armoured brigades together",
          towns: ["bardia", "tobruk", "gazala", "benghazi"],
        },
        hold: { ...TOBRUK, watch: "gazala" },
        calm: "Some brigades leave for the Far East in the new year. The calendar shows which, and when.",
      },
      {
        from: 270,
        key: "tobruk",
        advance: {
          title: "The last push",
          why: "Tobruk on the last day is a victory",
          towns: ["matruh", "barrani", "bardia", "tobruk", "derna", "benghazi"],
        },
        hold: { ...TOBRUK, watch: "gazala" },
        calm: "You have more of everything now. Refill, strike along the whole coast, and do not stop at Tobruk.",
      },
    ],
  ],
};
export const NEXT = "What next?";
export const OTHER = "Other";
