// What the men say, in their own language. `tools/barks.mjs` has them spoken, into public/barks.
// A file is called voice-situation-number, so new lines go at the end of their list.

/** Said on being picked, on orders, or when something happens. */
export type Situation =
  | "picked"
  | "again"
  | "move"
  | "attack"
  | "delegate"
  | "contact"
  | "fight"
  | "winning"
  | "losses"
  | "retreat"
  | "broken"
  | "noFuel"
  | "noWater"
  | "noAmmo"
  | "rest"
  | "arrive"
  | "town";
/** The words, and what they mean in English where they are not. */
export type Line = [text: string, english?: string];
export type Script = Record<Situation, Line[]>;

/** Voices by nation. A unit keeps its voice for the whole war. */
const VOICES = {
  german: ["de1", "de2"],
  italian: ["it1", "it2"],
  commonwealth: ["gb1", "gb2"],
};
/** The Commonwealth is one nation in the sim. Their unit keys tell who they are. */
const ABROAD: Record<string, string[]> = { aus: ["au1"], indian: ["in1"], polish: ["pl1"], south: ["za1"] };
export const voicesOf = ({ key, nation }: { key: string; nation: keyof typeof VOICES }) =>
  ABROAD[key.replace(/\d+$/, "")] ?? VOICES[nation];

export const BARKS: Record<string, Script> = {
  // A tank officer, dry and tired.
  de1: {
    picked: [
      ["Ich höre.", "I'm listening."],
      ["Hier Gefechtsstand. Kommen.", "Command post here. Go ahead."],
      ["Hier Führerwagen. Was liegt an?", "Command tank here. What's up?"],
    ],
    again: [
      ["Ja, ich höre Sie immer noch.", "Yes, I can still hear you."],
      [
        "Funkdisziplin, bitte. Der Tommy hört mit, und er langweilt sich schon.",
        "Wireless discipline, please. Tommy is listening, and he's getting bored.",
      ],
      ["Wenn Sie Sand suchen: Wir hätten da welchen.", "If you are looking for sand, we could spare some."],
    ],
    move: [
      ["Verstanden. Panzer, marsch!", "Understood. Tanks, advance!"],
      ["Motoren an. Wir rollen.", "Engines on. We're rolling."],
      [
        "Wird gemacht. Abstand halten, sonst frisst jeder den Staub.",
        "Will do. Keep your distance, or we all eat dust.",
      ],
    ],
    attack: [
      ["Luken dicht. Wir greifen an.", "Close hatches. We're attacking."],
      ["Feind voraus. Breitkeil, marsch!", "Enemy ahead. Wedge formation, advance!"],
    ],
    delegate: [["Gut. Ab hier führe ich selbst.", "Good. From here I lead it myself."]],
    contact: [
      [
        "Achtung! Feindpanzer, zwölf Uhr, achthundert!",
        "Look out! Enemy tanks, twelve o'clock, eight hundred!",
      ],
    ],
    fight: [
      ["Panzergranate! Feuer!", "Armour piercing! Fire!"],
      ["Weiterfahren! Nicht stehen bleiben!", "Keep driving! Don't stop!"],
    ],
    winning: [["Der Tommy weicht aus. Nachstoßen!", "Tommy is pulling back. After him!"]],
    losses: [["Zwo Wagen ausgefallen. Wir halten noch.", "Two tanks out. We are still holding."]],
    retreat: [["Absetzen! Langsam, und Rohre zum Feind.", "Break off! Slowly, and guns to the enemy."]],
    broken: [["Wir sind am Ende. Die Männer können nicht mehr.", "We are finished. The men can do no more."]],
    noFuel: [
      [
        "Kein Tropfen Sprit mehr. Wir sind jetzt ein Bunker.",
        "Not a drop of petrol left. We are a pillbox now.",
      ],
    ],
    noWater: [
      ["Das Wasser ist alle. Schicken Sie Kanister, sofort.", "The water is gone. Send cans, at once."],
    ],
    noAmmo: [["Nur noch fünf Schuss je Wagen.", "Only five rounds left per tank."]],
    rest: [
      ["Motoren aus. Wer kann, schläft unterm Wagen.", "Engines off. Anyone who can, sleep under the tank."],
    ],
    arrive: [
      [
        "Verstärkung zur Stelle. Mein Gott, ist das heiß hier.",
        "Reinforcements reporting. My God, it's hot here.",
      ],
    ],
    town: [["Die Stadt ist unser. Zuerst die Brunnen prüfen.", "The town is ours. Check the wells first."]],
  },
  // A lance corporal from Berlin, never short of a remark.
  de2: {
    picked: [
      ["Zur Stelle!", "Present!"],
      ["Ja, Chef?", "Yes, chief?"],
      ["Wat jibt's denn?", "What's the matter?"],
    ],
    again: [
      ["Mensch, ick steh doch schon.", "Man, I'm already on my feet."],
      [
        "Heute gibt's Alten Mann aus der Dose. Und morgen auch.",
        "Today it's Old Man out of the tin. And tomorrow too. (Italian tinned meat, marked A.M.)",
      ],
      [
        "Die Fliegen hier? Die haben mehr Dienstjahre als ich.",
        "The flies here? They have served longer than I have.",
      ],
      [
        "Meine Mutter denkt, ich lieg am Strand. Stimmt ja auch. Nur das Wasser fehlt.",
        "My mother thinks I'm lying on a beach. True enough. Only the water is missing.",
      ],
    ],
    move: [
      ["Aufsitzen, Kameraden!", "Mount up, lads!"],
      ["Schon unterwegs. Immer dem Sand nach.", "On our way. Just follow the sand."],
      ["Alles klar, es geht los!", "All right, off we go!"],
    ],
    attack: [
      ["Auf geht's! Kopf runter und durch!", "Here we go! Heads down and through!"],
      ["Sprung auf, marsch, marsch!", "Up and forward, at the double!"],
    ],
    delegate: [["Der Alte übernimmt. Na dann.", "The old man takes over. Well then."]],
    contact: [["Da drüben, Tommys! Deckung!", "Over there, Tommies! Take cover!"]],
    fight: [
      ["Munition! Wo bleibt die Munition?", "Ammunition! Where's that ammunition?"],
      ["Köpfe runter! Pak links!", "Heads down! Anti-tank gun, left!"],
    ],
    winning: [["Sie türmen! Die türmen wirklich!", "They're running! They really are!"]],
    losses: [["Sanitäter! Schnell, hierher!", "Medic! Quick, over here!"]],
    retreat: [["Zurück! Nehmt die Verwundeten mit!", "Back! Take the wounded with you!"]],
    broken: [
      ["Schluss. Wir können nicht mehr. Lasst uns liegen.", "That's it. We can do no more. Let us lie."],
    ],
    noFuel: [["Tank leer. Hat jemand ein Kamel?", "Tank's empty. Has anybody got a camel?"]],
    noWater: [
      ["Feldflasche leer. Sogar der Kaffee ist Staub.", "Water bottle's empty. Even the coffee is dust."],
    ],
    noAmmo: [["Letzter Gurt! Danach werfen wir mit Dosen.", "Last belt! After that we throw tins."]],
    rest: [["Endlich Pause. Weckt mich, wenn's schneit.", "A rest at last. Wake me when it snows."]],
    arrive: [["Frisch aus Neapel. Wo ist hier der Schatten?", "Fresh from Naples. Where's the shade here?"]],
    town: [["Wir sind drin! Gibt's hier ein Bett?", "We're in! Is there a bed here?"]],
  },
  // A captain who has been here since the first war in the desert.
  it1: {
    picked: [
      ["Comandi!", "At your orders!"],
      ["Agli ordini.", "At your service."],
      ["Qui il comando. Dite pure.", "Command here. Go ahead."],
    ],
    again: [
      ["Vi ho sentito. Anche gli inglesi vi hanno sentito.", "I heard you. The English heard you too."],
      ["Ho chiesto carri armati. Mi hanno mandato limoni.", "I asked for tanks. They sent me lemons."],
      [
        "Conosco ogni pietra di questo deserto. Sono tutte uguali.",
        "I know every stone in this desert. They are all the same.",
      ],
    ],
    move: [
      ["Ricevuto. In marcia!", "Received. March!"],
      ["Avanti, ragazzi. Con calma, ma avanti.", "Forward, boys. Easy, but forward."],
      ["Mettete in moto. Si parte.", "Start up. We're leaving."],
    ],
    attack: [
      ["Reparto, all'attacco! Con me!", "Unit, attack! With me!"],
      ["Avanti! Savoia!", "Forward! Savoy! (the old battle cry of the royal army)"],
    ],
    delegate: [["Bene. Da qui ci penso io.", "Good. I'll take care of it from here."]],
    contact: [["Nemico in vista! Pezzi in batteria!", "Enemy in sight! Guns into action!"]],
    fight: [
      ["Fuoco a volontà!", "Fire at will!"],
      ["Tenete la linea! Tenete!", "Hold the line! Hold!"],
    ],
    winning: [["Si ritirano! Bravi, ragazzi, bravi!", "They're withdrawing! Well done, boys!"]],
    losses: [
      ["Abbiamo perso molti uomini. Ma siamo ancora qui.", "We've lost many men. But we are still here."],
    ],
    retreat: [["Ripiegare! In ordine, ripiegare!", "Fall back! In good order, fall back!"]],
    broken: [["I miei uomini hanno dato tutto. Basta.", "My men have given everything. Enough."]],
    noFuel: [["Siamo senza benzina. Fermi come statue.", "We're out of petrol. Still as statues."]],
    noWater: [
      ["Niente acqua per la pasta. Ditelo pure a Roma.", "No water for the pasta. You may tell Rome."],
    ],
    noAmmo: [["Munizioni quasi finite. Contate i colpi.", "Ammunition nearly gone. Count your shots."]],
    rest: [["Riposo. Scrivete a casa, finché si può.", "Stand easy. Write home while you can."]],
    arrive: [["Reparto al completo. Dove ci volete?", "Unit complete. Where do you want us?"]],
    town: [["La città è nostra. Rispettate la gente.", "The town is ours. Respect the people."]],
  },
  // A soldier from Naples who misses his kitchen.
  it2: {
    picked: [
      ["Presente!", "Present!"],
      ["Eccomi, eccomi.", "Here I am, here I am."],
      ["Signorsì!", "Yes, sir!"],
    ],
    again: [
      ["Un momento! L'acqua sta per bollire!", "One moment! The water is about to boil!"],
      [
        "Sabbia nel caffè, sabbia nel pane. Almeno il pepe non serve.",
        "Sand in the coffee, sand in the bread. At least we need no pepper.",
      ],
      [
        "Sulla scatoletta c'è scritto A.M. Nessuno osa chiedere cosa vuol dire.",
        "The tin says A.M. Nobody dares to ask what it stands for.",
      ],
      ["Se mi chiamate ancora, vi faccio mezzo piatto.", "Call me once more and you get half a plate."],
    ],
    move: [
      ["Andiamo, andiamo!", "Let's go, let's go!"],
      ["Si va! E chi si è seduto sulla mia borraccia?", "Off we go! And who sat on my water bottle?"],
      ["Subito! Piedi miei, coraggio.", "At once! Courage, my poor feet."],
    ],
    attack: [
      ["Sotto, ragazzi! Tutti insieme!", "At them, boys! All together!"],
      ["Avanti! E Santa Barbara ci guardi!", "Forward! And Saint Barbara watch over us!"],
    ],
    delegate: [["Comanda lui? Meglio così.", "He's in command? Better that way."]],
    contact: [["Gli inglesi! Laggiù, a destra!", "The English! Over there, on the right!"]],
    fight: [
      ["Spara! Spara! Non ti fermare!", "Shoot! Shoot! Don't stop!"],
      ["Giù la testa! Giù!", "Keep your head down! Down!"],
    ],
    winning: [["Scappano! Mamma mia, scappano!", "They're running! Good heavens, they're running!"]],
    losses: [["Barella! Presto, una barella!", "Stretcher! Quick, a stretcher!"]],
    retreat: [["Indietro! Via, via, indietro!", "Back! Go, go, back!"]],
    broken: [["Non ce la facciamo più. Non ce la facciamo.", "We can't go on. We just can't."]],
    noFuel: [["Serbatoio vuoto. Chi spinge?", "Tank's empty. Who's pushing?"]],
    noWater: [
      [
        "Capitano, è una tragedia: non c'è acqua per la pasta!",
        "Captain, a tragedy: there's no water for the pasta!",
      ],
    ],
    noAmmo: [["Ho tre colpi e un cucchiaio!", "I've got three rounds and a spoon!"]],
    rest: [["Finalmente. Zitti tutti, si cucina.", "At last. Quiet, everyone, we're cooking."]],
    arrive: [["Siamo arrivati! Si mangia?", "We've arrived! Is there food?"]],
    town: [["Una città vera! Con una cucina!", "A real town! With a kitchen!"]],
  },
  // A regular officer who finds it all rather tiresome.
  gb1: {
    picked: [["Hullo. Go ahead, over."], ["Yes, what is it?"], ["Receiving you strength five. Over."]],
    again: [
      ["Still here, old boy. Still sand."],
      ["Do get off the air. Some of us are being shot at."],
      ["Third brew interrupted today. One keeps count."],
      ["I was promised Cairo and a cold bath. I have a tin and a fly."],
    ],
    move: [["Will do. Moving now. Out."], ["Very good. Driver, advance."], ["Right-ho. Off into the blue."]],
    attack: [["Right, let's get on with it. Advance!"], ["Conform to me. We're going straight in."]],
    delegate: [["Leave it with me. I'll manage."]],
    contact: [["Enemy tanks, one thousand yards, hull down!"]],
    fight: [["Two pounder, traverse left. On! Fire!"], ["Steady. Pick your targets."]],
    winning: [["Jerry's pulling out. Jolly good show!"]],
    losses: [["Losses are heavy. Carrying on."]],
    retreat: [["Pull back, all stations. Make smoke."]],
    broken: [["There's nobody left to send, I'm afraid."]],
    noFuel: [["Bone dry. We shan't move an inch without petrol."]],
    noWater: [["No water. And no tea. It is really quite serious."]],
    noAmmo: [["Down to our last few rounds. Do hurry."]],
    rest: [["Stand down. Get your heads down, chaps."]],
    arrive: [["Reporting for duty. Awfully sandy, isn't it?"]],
    town: [["Town's ours. Mind the booby traps."]],
  },
  // A London sergeant, called up twice.
  gb2: {
    picked: [["Sergeant here, sir."], ["What's the flap?"], ["All present and mostly correct, sir."]],
    again: [
      ["Bully beef again, sir. Hot, on account of the sun."],
      ["You could've let the tea brew first, sir."],
      ["That fly's been with us since Benghazi. We've put him on the strength."],
      ["Join the army, see the world, they said. All I've seen is sand."],
    ],
    move: [
      ["Right, you lot, on the trucks!"],
      ["Moving, sir. Mind the soft sand!"],
      ["Come on, brew's over. Let's be having you!"],
    ],
    attack: [["Fix bayonets! Follow me!"], ["Up and at 'em, lads!"]],
    delegate: [["Officer's got it, then. Lord help us."]],
    contact: [["Jerry, half right! Take cover!"]],
    fight: [["Keep that Bren going!"], ["Get your bleeding heads down!"]],
    winning: [["They've had enough! Look at 'em scarper!"]],
    losses: [["Stretcher bearers! Over here, quick!"]],
    retreat: [["Back to the trucks! Leg it!"]],
    broken: [["The lads are done in, sir. Proper done in."]],
    noFuel: [["Out of petrol, sir. Them flimsy tins leak like a sieve."]],
    noWater: [["Not a drop, sir. We're shaving in last week's tea."]],
    noAmmo: [["Running out of rounds here! Make 'em count!"]],
    rest: [["Kettle on, boots off. Lovely."]],
    arrive: [["Fresh off the boat, sir. Which way's the shade?"]],
    town: [["We're in, sir! Anyone seen a pub?"]],
  },
  // A sheep shearer from the outback, impressed by nothing.
  au1: {
    picked: [["Yeah, what's up?"], ["G'day, sir."], ["Ready when you are, cobber."], ["Go on, then."]],
    again: [
      ["Strewth, give it a rest, mate."],
      ["Don't come the raw prawn with me, sir."],
      ["Seen better flies back home. Bigger, too."],
      ["Wouldn't it? Bully beef and biscuits. Again."],
      ["I came for the beach. Nobody said there'd be this much of it."],
    ],
    move: [
      ["Righto, we're off."],
      ["Too right. Grab your gear, boys."],
      ["She'll be right. Moving."],
      ["Shake a leg, you blokes!"],
    ],
    attack: [
      ["Come on, boys, into 'em!"],
      ["Righto, let's have a stoush!"],
      ["Bayonets, fellas. Nice and quiet."],
    ],
    delegate: [["The boss has got it. Fair enough."]],
    contact: [["Fritz, dead ahead! Get down!"], ["Tanks! Let 'em come, get the ones behind!"]],
    fight: [
      ["Give 'em some more!"],
      ["Stay in your holes, boys, and keep shooting!"],
      ["Is that all you've got, Fritz?"],
    ],
    winning: [["They're clearing out! You beauty!"], ["Fair dinkum, they're running!"]],
    losses: [["We're copping it here! Need a stretcher!"], ["Lost some good mates today."]],
    retreat: [["Pull out, boys! Don't leave anyone!"]],
    broken: [["We're buggered, sir. That's the truth of it."]],
    noFuel: [["Tank's dry. Reckon we walk."]],
    noWater: [["Not a drop left. Dry as a chip."]],
    noAmmo: [["Nearly out of ammo! Bring us some, quick smart!"]],
    rest: [["Smoko, boys. Ten minutes."]],
    arrive: [["Here we are, then. Where's the blue?"], ["Righto, the cavalry's here. No horses, but."]],
    town: [["Town's ours! First shout's on the brigadier!"]],
  },
  // A senior Indian officer of a cavalry regiment, precise and proud. English, with Hindustani to his men.
  in1: {
    picked: [
      ["Yes, sahib. We are ready."],
      ["Subedar speaking. Go ahead."],
      ["Your orders, sir?"],
      ["Hukum, sahib?", "Your order, sir?"],
    ],
    again: [
      ["You have called four times, sahib. I am still the same man."],
      ["They took our horses and gave us trucks. A horse would find water."],
      ["I have seen Rajputana in June, sir. This is a pleasant spring."],
      ["The cook makes a curry of bully beef. We call it courage."],
    ],
    move: [
      ["Very good, sir. Chalo, chalo!", "Very good, sir. Let's go, let's go!"],
      ["Thik hai. We are moving.", "All right. We are moving."],
      ["Start the trucks. Keep well spread."],
      ["At once, sahib."],
    ],
    attack: [
      ["Follow me! For the honour of the regiment!"],
      ["Chalo, bhaiyon! Forward!", "Come on, brothers! Forward!"],
      ["We go in now. Quietly, then all at once."],
    ],
    delegate: [["You may leave this to me, sir."]],
    contact: [["Enemy in front! Take positions!"], ["Dushman! On the ridge!", "The enemy! On the ridge!"]],
    fight: [
      ["Hold your fire. Hold. Now!"],
      ["Stand fast, brothers! Stand fast!"],
      ["Maro! Fire!", "Hit them! Fire!"],
    ],
    winning: [
      ["Shabash! They are breaking!", "Well done! They are breaking!"],
      ["They are going back! Keep on!"],
    ],
    losses: [["We have many wounded, sir. We hold."], ["Good men are lost. The line is not."]],
    retreat: [["Fall back by sections! Cover each other!"]],
    broken: [["The men can do no more, sahib. Nor can I."]],
    noFuel: [["The trucks are dry, sir. A horse is never dry."]],
    noWater: [["Pani khatam. There is no water, sahib.", "Water's finished. There is no water, sir."]],
    noAmmo: [["A few rounds each, sir. We will use them well."]],
    rest: [["Rest now. Make tea. Strong, and sweet."]],
    arrive: [["The brigade has arrived, sir. All present."], ["We are here, sahib. It was a long road."]],
    town: [["The town is taken, sir. Put guards on the wells."]],
  },
  // From a brigade that walked out of Poland and still means to walk back.
  pl1: {
    picked: [
      ["Rozkaz!", "Yes, sir!"],
      ["Słucham.", "I'm listening."],
      ["Gotowi, panie kapitanie.", "Ready, Captain."],
      ["Tak jest!", "Yes, sir!"],
    ],
    again: [
      ["Słyszałem za pierwszym razem.", "I heard you the first time."],
      ["Do domu daleko. Ale kierunek dobry.", "Home is far away. But the direction is right."],
      [
        "Anglicy dali nam herbatę z mlekiem. I to są sojusznicy.",
        "The English gave us tea with milk. And these are our allies.",
      ],
      [
        "Piasek w butach, piasek w zupie. A gdzie morze?",
        "Sand in my boots, sand in the soup. And where's the sea?",
      ],
    ],
    move: [
      ["Naprzód, marsz!", "Forward, march!"],
      ["Ruszamy, chłopcy.", "We're moving, lads."],
      ["Idziemy. Byle bliżej domu.", "On our way. As long as it's nearer home."],
      ["Rozkaz przyjęty.", "Order received."],
    ],
    attack: [
      ["Do ataku! Naprzód!", "Attack! Forward!"],
      ["Bagnet na broń!", "Fix bayonets!"],
      ["Za mną, chłopcy!", "Follow me, lads!"],
    ],
    delegate: [["Dobrze. Poradzimy sobie sami.", "Good. We'll manage by ourselves."]],
    contact: [
      ["Nieprzyjaciel na wprost!", "Enemy straight ahead!"],
      ["Uwaga! Czołgi z lewej!", "Look out! Tanks on the left!"],
    ],
    fight: [
      ["Ognia! Ognia!", "Fire! Fire!"],
      ["Trzymać się! Ani kroku w tył!", "Hold on! Not one step back!"],
      ["Granaty! Teraz!", "Grenades! Now!"],
    ],
    winning: [
      ["Uciekają! Dalej, dalej!", "They're running! On, on!"],
      ["Dobra robota, chłopcy!", "Good work, lads!"],
    ],
    losses: [
      ["Sanitariusz! Tutaj!", "Medic! Here!"],
      ["Mamy duże straty. Trzymamy się.", "Heavy losses. We're holding on."],
    ],
    retreat: [["Wycofać się! Zabrać rannych!", "Withdraw! Take the wounded!"]],
    broken: [["Nie mamy już sił. Nikt nie ma.", "We have no strength left. Nobody has."]],
    noFuel: [
      ["Brak benzyny. Pójdziemy pieszo, nie pierwszy raz.", "No petrol. We'll walk, not for the first time."],
    ],
    noWater: [["Nie ma wody. Ani kropli.", "There's no water. Not a drop."]],
    noAmmo: [["Kończy się amunicja!", "Ammunition's running out!"]],
    rest: [["Odpoczynek. Kto ma papierosa?", "Rest. Who's got a cigarette?"]],
    arrive: [
      ["Brygada melduje się na rozkaz.", "The brigade reports as ordered."],
      ["Jesteśmy. Gdzie ten front?", "We're here. Where's this front?"],
    ],
    town: [["Miasto zdobyte! Szkoda, że nie Kraków.", "Town taken! Pity it isn't Kraków."]],
  },
  // A farmer from the Karoo, at home in dry country.
  za1: {
    picked: [["Ja, I'm listening."], ["Ready here, sir."], ["Ja, what's it now?"], ["Springboks here, sir."]],
    again: [
      ["Ag, man, leave a fellow in peace.", "Oh, man, leave a fellow in peace."],
      ["My farm's got less rain than this. Not much less."],
      [
        "Send biltong, sir. This bully beef is a sad story.",
        "Send dried meat, sir. This bully beef is a sad story.",
      ],
      ["In the Karoo we'd call this good grazing."],
    ],
    move: [
      ["Right, let's trek."],
      ["Kom, kêrels, we're off!", "Come, lads, we're off!"],
      ["Ja, moving now, sir."],
      ["Load up! Watch out for the dongas!", "Load up! Watch out for the gullies!"],
    ],
    attack: [
      ["Come on, Springboks! At them!"],
      ["Vorentoe, kêrels!", "Forward, lads!"],
      ["Spread out and go in low."],
    ],
    delegate: [["Leave it to me, sir. I know dry country."]],
    contact: [["Panzers! Coming over the rise!"], ["There, by the ridge! Get down!"]],
    fight: [
      ["Keep firing, man! Keep firing!"],
      ["Vasbyt, kêrels! Hold on!", "Bite hard, lads! Hold on!"],
      ["Wait till you see the crosses!"],
    ],
    winning: [["They're turning back! Lekker!", "They're turning back! Lovely!"], ["Ja, look at them trek!"]],
    losses: [["They're hitting us hard, sir!"], ["Stretcher! I've got men down here!"]],
    retreat: [["Back, back! Get to the trucks!"]],
    broken: [["We're finished, sir. There's hardly a man standing."]],
    noFuel: [["No petrol. We need an ox wagon, sir."]],
    noWater: [["No water, sir. Even the Karoo's got a windpump."]],
    noAmmo: [["Ammo's nearly gone here, sir!"]],
    rest: [["Outspan, kêrels. Get a fire going.", "Unharness, lads. Get a fire going."]],
    arrive: [["South Africans here. Where do you want us?"], ["Long trek, sir. Kenya was greener."]],
    town: [["Town's ours, sir. Now, who's got a cold beer?"]],
  },
};
