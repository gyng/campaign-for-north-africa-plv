// The weeks of a war and what history has to say about them. A theatre without weeks of its own just shows dates.
export type Numbering = {
  /** The first day of turn 1. */
  first: string;
  turns: number;
};
const NUMBERINGS: Partial<Record<string, Numbering>> = {
  // The whole game is 111 turns of a week. The race starts on 24 March 1941 with the third stage of turn 26 [61.2],
  // and two stages are 4.7 days, so turn 26 starts on 19 March and turn 1 is 25 weeks before that.
  africa: { first: "1940-09-25", turns: 111 },
};
export type Past = { date: string; text: string; page?: string };
/** `page` is a Wikipedia article, as in wiki.ts. */
/** By theatre. */
export const HISTORY: Partial<Record<string, Past[]>> = {
  africa: [
    {
      date: "1940-10-28",
      text: "Italy invades Greece. The war there will take troops from both sides in Africa.",
      page: "Greco-Italian War",
    },
    {
      date: "1940-12-09",
      text: "The British attack the camps round Sidi Barrani.",
      page: "Operation Compass",
    },
    { date: "1941-01-05", text: "Bardia falls to the Australians.", page: "Battle of Bardia" },
    { date: "1941-01-22", text: "Tobruk falls.", page: "British capture of Tobruk" },
    { date: "1941-02-07", text: "The Italian Tenth Army surrenders.", page: "Battle of Beda Fomm" },
    { date: "1941-02-11", text: "Mussolini dismisses Marshal Graziani.", page: "Rodolfo Graziani" },
    { date: "1941-02-12", text: "Rommel lands at Tripoli.", page: "Erwin Rommel" },
    { date: "1941-03-21", text: "The oasis of Jarabub falls to the Australians.", page: "Siege of Giarabub" },
    { date: "1941-03-24", text: "Rommel takes El Agheila.", page: "Operation Sonnenblume" },
    { date: "1941-04-06", text: "Germany invades Greece and Yugoslavia.", page: "Battle of Greece" },
    { date: "1941-04-08", text: "Mechili surrenders to the Axis.", page: "Operation Sonnenblume" },
    { date: "1941-04-10", text: "The siege of Tobruk begins.", page: "Siege of Tobruk" },
    { date: "1941-05-15", text: "A short British attack at the frontier.", page: "Operation Brevity" },
    { date: "1941-05-20", text: "German paratroops land on Crete.", page: "Battle of Crete" },
    { date: "1941-06-15", text: "The British try to relieve Tobruk, and fail.", page: "Operation Battleaxe" },
    { date: "1941-06-22", text: "Germany invades the Soviet Union.", page: "Operation Barbarossa" },
    {
      date: "1941-07-05",
      text: "Auchinleck takes over from Wavell in the Middle East.",
      page: "Claude Auchinleck",
    },
    { date: "1941-11-18", text: "Eighth Army crosses the frontier.", page: "Operation Crusader" },
    { date: "1941-12-07", text: "Japan attacks Pearl Harbor.", page: "Attack on Pearl Harbor" },
    { date: "1942-01-02", text: "Bardia surrenders to the South Africans.", page: "Operation Crusader" },
    { date: "1942-01-21", text: "Rommel attacks again from El Agheila.", page: "Battle of Gazala" },
    {
      date: "1942-02-07",
      text: "Mussolini orders the Jews of Cyrenaica to be interned. Of about 2,600 who were sent to the camp at Giado, 562 died, most of them of hunger and typhus.",
      page: "Giado concentration camp",
    },
    { date: "1942-05-26", text: "Rommel drives round the Gazala line.", page: "Battle of Gazala" },
    { date: "1942-06-10", text: "The Free French leave Bir Hakeim.", page: "Battle of Bir Hakeim" },
    { date: "1942-06-21", text: "Tobruk falls to the Axis.", page: "Axis capture of Tobruk" },
    { date: "1942-07-01", text: "The Axis is stopped at El Alamein.", page: "First Battle of El Alamein" },
    {
      date: "1942-08-15",
      text: "Alexander takes over from Auchinleck, and Montgomery leads Eighth Army.",
      page: "Harold Alexander, 1st Earl Alexander of Tunis",
    },
    {
      date: "1942-08-30",
      text: "Rommel's last attack in Egypt is stopped.",
      page: "Battle of Alam el Halfa",
    },
    { date: "1942-10-23", text: "Eighth Army attacks at El Alamein.", page: "Second Battle of El Alamein" },
    {
      date: "1942-10-24",
      text: "Georg Stumme, who leads the Axis army while Rommel is ill, dies at the front.",
      page: "Georg Stumme",
    },
    { date: "1942-11-08", text: "The Allies land in Morocco and Algeria.", page: "Operation Torch" },
    { date: "1942-11-13", text: "Eighth Army is back in Tobruk." },
  ],
  malaya: [
    {
      date: "1941-12-08",
      text: "Japan lands at Singora, Patani and Kota Bharu.",
      page: "Battle of Kota Bharu",
    },
    {
      date: "1941-12-10",
      text: "Aircraft sink the Prince of Wales and the Repulse.",
      page: "Sinking of Prince of Wales and Repulse",
    },
    { date: "1941-12-12", text: "The line at Jitra breaks.", page: "Battle of Jitra" },
    { date: "1941-12-17", text: "The British leave Penang.", page: "Penang" },
    {
      date: "1941-12-24",
      text: "Paris takes over the 11th Indian Division from Murray-Lyon. Moorhead, Stewart and Selby lead its brigades.",
      page: "Archibald Paris",
    },
    { date: "1941-12-30", text: "The 11th Indian Division stands at Kampar.", page: "Battle of Kampar" },
    {
      date: "1942-01-07",
      text: "Tanks break through two brigades at Slim River.",
      page: "Battle of Slim River",
    },
    { date: "1942-01-11", text: "Kuala Lumpur falls.", page: "Battle of Kuala Lumpur" },
    { date: "1942-01-14", text: "Australians ambush the road near Gemas.", page: "Battle of Gemas" },
    {
      date: "1942-01-14",
      text: "Key, who led the 8th Indian Brigade, takes over the 11th Division. Paris goes back to the 12th Brigade.",
      page: "Billy Key",
    },
    { date: "1942-01-15", text: "The Guards cross the Muar river.", page: "Battle of Muar" },
    {
      date: "1942-01-22",
      text: "At Parit Sulong, Japanese soldiers kill about 150 wounded prisoners.",
      page: "Parit Sulong Massacre",
    },
    {
      date: "1942-01-31",
      text: "The last troops cross to Singapore, and blow a gap in the causeway.",
      page: "Johor–Singapore Causeway",
    },
    { date: "1942-02-08", text: "Japan lands on Singapore island.", page: "Battle of Sarimbun Beach" },
    { date: "1942-02-15", text: "Singapore surrenders.", page: "Fall of Singapore" },
    {
      date: "1942-02-15",
      text: "From 18 February the Japanese army kills many thousands of civilians in Singapore, most of them Chinese.",
      page: "Sook Ching",
    },
  ],
  holland: [
    {
      date: "1944-09-17",
      text: "Airborne troops land near Eindhoven, Nijmegen and Arnhem, and XXX Corps crosses the border.",
      page: "Operation Market Garden",
    },
    {
      date: "1944-09-17",
      text: "The Dutch government in London calls a railway strike.",
      page: "Dutch famine of 1944–1945",
    },
    { date: "1944-09-18", text: "Eindhoven is free.", page: "Eindhoven" },
    {
      date: "1944-09-19",
      text: "A new bridge at Son is ready at dawn, and in the morning XXX Corps reaches the Americans at Grave and Nijmegen.",
      page: "Operation Market Garden",
    },
    {
      date: "1944-09-20",
      text: "American paratroops cross the Waal in boats, and both bridges at Nijmegen are taken.",
      page: "Battle of Nijmegen",
    },
    {
      date: "1944-09-21",
      text: "The last British at the bridge in Arnhem are overcome. Polish paratroops land at Driel.",
      page: "Battle of Arnhem",
    },
    { date: "1944-09-22", text: "German attacks cut the road near Veghel.", page: "Operation Market Garden" },
    {
      date: "1944-09-23",
      text: "The American glider regiment and the last Poles land, four days late.",
      page: "Operation Market Garden",
    },
    {
      date: "1944-09-25",
      text: "In the night the British leave the north bank of the Rhine.",
      page: "Battle of Arnhem",
    },
    {
      date: "1944-09-26",
      text: "The Germans answered the railway strike by stopping food for the cities in the west. In the Hunger Winter that followed, about 20,000 people died.",
      page: "Dutch famine of 1944–1945",
    },
  ],
  china: [
    { date: "1938-06-13", text: "Anking falls.", page: "Battle of Wuhan" },
    {
      date: "1938-06-14",
      text: "The Yellow River floods the plain north of here. The Chinese army broke its dikes to stop the Japanese. 30,000 to 89,000 people drown, and with hunger and disease some 400,000 to 500,000 die.",
      page: "1938 Yellow River flood",
    },
    { date: "1938-06-26", text: "The river fort at Matang falls.", page: "Battle of Wuhan" },
    { date: "1938-07-05", text: "Hukow falls.", page: "Battle of Wuhan" },
    {
      date: "1938-07-26",
      text: "Kiukiang falls. Japanese troops kill and rape many of its people.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-07-29",
      text: "Japan and the Soviet Union fight on the border of Korea.",
      page: "Battle of Lake Khasan",
    },
    {
      date: "1938-08-22",
      text: "Japanese troops use poison gas near Juichang. From August to October the order to use it is given 375 times.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-08-27",
      text: "The Japanese 2nd Army sets out from Hofei, north of the mountains.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-09-29",
      text: "The fortress at Tienkiachen falls, after weeks of fighting and more gas.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-09-30",
      text: "Germany gets the Sudetenland at Munich.",
      page: "Munich Agreement",
    },
    {
      date: "1938-10-10",
      text: "China wins at Wankialing. The Japanese 106th Division is surrounded and loses thousands of men.",
      page: "Battle of Wanjialing",
    },
    {
      date: "1938-10-12",
      text: "Sinyang falls, and the railway to the north is cut.",
      page: "Battle of Wuhan",
    },
    {
      date: "1938-10-21",
      text: "Canton falls, and with it the railway that fed Wuhan.",
      page: "Canton Operation",
    },
    { date: "1938-10-25", text: "The Chinese army leaves Hankow.", page: "Battle of Wuhan" },
    {
      date: "1938-10-26",
      text: "Japanese troops enter Hankow and Wuchang. The war goes on for seven more years.",
      page: "Battle of Wuhan",
    },
  ],
  // Dates after the Wikipedia articles that each line links to, read in December 2026.
  russia: [
    {
      date: "1941-06-22",
      text: "Germany invades the Soviet Union. Its leaders planned this as a war of annihilation, and millions of civilians and prisoners were murdered or starved in it.",
      page: "Operation Barbarossa",
    },
    {
      date: "1941-06-22",
      text: "German orders for this war, given on 6 June, say that captured political officers are to be shot.",
      page: "Commissar Order",
    },
    {
      date: "1941-06-27",
      text: "In Bialystok, German police murder about 2,000 Jews. They burn some 700 or more alive in the Great Synagogue.",
      page: "Great Synagogue (Białystok)",
    },
    { date: "1941-06-28", text: "German tanks take Minsk.", page: "Battle of Białystok–Minsk" },
    {
      date: "1941-06-29",
      text: "Bombers end the defence of the East Fort at Brest.",
      page: "Defense of Brest Fortress",
    },
    {
      date: "1941-07-03",
      text: "In these days the SS murder 2,000 educated Jews of Minsk. Behind the whole front the Einsatzgruppen shoot Jews, first men and soon women and children.",
      page: "Einsatzgruppen",
    },
    {
      date: "1941-07-06",
      text: "Two Soviet mechanized corps attack near Lepel, and are broken.",
      page: "Battle of Smolensk (1941)",
    },
    {
      date: "1941-07-09",
      text: "The pockets west of Minsk are gone. The Soviet side has lost over 400,000 men in 18 days.",
      page: "Battle of Białystok–Minsk",
    },
    { date: "1941-07-16", text: "Germans break into Smolensk.", page: "Battle of Smolensk (1941)" },
    {
      date: "1941-07-20",
      text: "The Germans shut the Jews of Minsk into a ghetto. Nearly all of them are murdered in the end.",
      page: "Minsk Ghetto",
    },
    {
      date: "1941-07-22",
      text: "Dmitry Pavlov, who led the Western Front, is shot on Stalin's orders, and so is Aleksandr Korobkov of the 4th Army. Both were cleared after Stalin's death.",
      page: "Dmitry Pavlov (general)",
    },
    {
      date: "1941-08-05",
      text: "The fight in the pocket at Smolensk ends.",
      page: "Battle of Smolensk (1941)",
    },
    {
      date: "1941-08-21",
      text: "Hitler turns Guderian's tanks south towards Kiev. In this game they may go on.",
      page: "Battle of Kiev (1941)",
    },
    { date: "1941-09-06", text: "The Red Army takes Yelnya back.", page: "Yelnya offensive" },
    { date: "1941-09-30", text: "Guderian opens the attack on Moscow.", page: "Battle of Moscow" },
    {
      date: "1941-10-07",
      text: "Four Soviet armies are cut off at Vyazma, and the first snow falls. It melts and turns the roads to mud.",
      page: "Battle of Moscow",
    },
    { date: "1941-10-10", text: "Zhukov takes command before Moscow.", page: "Georgy Zhukov" },
    {
      date: "1941-10-15",
      text: "Soviet prisoners are starving in open camps. From October to January, 300,000 to 500,000 die each month in German hands. By the end of the war it is about three million.",
      page: "German atrocities committed against Soviet prisoners of war",
    },
    {
      date: "1941-10-18",
      text: "Mozhaisk falls. Kaluga and Kalinin fell in the days before.",
      page: "Battle of Moscow",
    },
    {
      date: "1941-11-07",
      text: "In Minsk the Germans murder at least 12,000 Jews of the ghetto.",
      page: "Minsk Ghetto",
    },
    {
      date: "1941-11-07",
      text: "Soldiers parade on Red Square, and march on to the front.",
      page: "1941 October Revolution Parade",
    },
    {
      date: "1941-11-15",
      text: "The ground is frozen, and the Germans attack again.",
      page: "Battle of Moscow",
    },
    { date: "1941-11-23", text: "Klin falls.", page: "Battle of Moscow" },
    {
      date: "1941-11-27",
      text: "German tanks cross the Moscow-Volga Canal, about 35 km from the Kremlin.",
      page: "Battle of Moscow",
    },
    {
      date: "1941-12-05",
      text: "The Red Army goes over to the attack, in great cold.",
      page: "Battle of Moscow",
    },
  ],
  // After Wikipedia, read in December 2026. Its articles name their sources.
  vietnam: [
    {
      date: "1972-03-30",
      text: "The army of North Vietnam attacks across the Demilitarised Zone and from Laos with tanks and heavy guns. In the North the offensive is named after Nguyen Hue, an emperor who drove out a Chinese army.",
      page: "Easter Offensive",
    },
    {
      date: "1972-04-02",
      text: "Camp Carroll surrenders with its garrison and guns. The same day the bridge at Dong Ha is blown up before the tanks can cross.",
      page: "First Battle of Quảng Trị",
    },
    {
      date: "1972-04-06",
      text: "The United States bombs North Vietnam again, day after day.",
      page: "Operation Linebacker",
    },
    { date: "1972-04-07", text: "Loc Ninh falls. The road to An Loc is open.", page: "Battle of Loc Ninh" },
    {
      date: "1972-04-13",
      text: "Tanks enter An Loc and are stopped in its streets. The siege goes on into June.",
      page: "Battle of An Lộc",
    },
    {
      date: "1972-04-16",
      text: "American bombers strike Hanoi and Haiphong. Hanoi says that 60 civilians are killed in these days.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-04-24",
      text: "Tan Canh and Dak To fall to infantry and tanks from two sides. Only Vo Dinh lies between them and Kontum.",
      page: "Battle of Kontum",
    },
    {
      date: "1972-04-29",
      text: "Soldiers and civilians flee Quang Tri on Highway 1, and the army of the North shells and shoots at the road until 2 May. The Red Cross put the dead at about 2,000. Others say 5,000.",
      page: "Shelling of Highway 1",
    },
    {
      date: "1972-05-01",
      text: "The South gives up Quang Tri. It is the only provincial capital that falls in this offensive.",
      page: "First Battle of Quảng Trị",
    },
    {
      date: "1972-05-03",
      text: "Soldiers who have fled from Quang Tri loot shops in Hue and burn the central market.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-05-09",
      text: "American aircraft drop mines before Haiphong and the other ports of the North.",
      page: "Operation Pocket Money",
    },
    {
      date: "1972-05-10",
      text: "The air campaign called Linebacker begins against the railways, bridges and depots of the North. It goes on until 23 October, and kills civilians too.",
      page: "Operation Linebacker",
    },
    {
      date: "1972-05-11",
      text: "The heaviest attack on An Loc fails after four days. The town is in ruins, and thousands of its people are still in it.",
      page: "Battle of An Lộc",
    },
    {
      date: "1972-05-14",
      text: "The first attack on the town of Kontum is stopped. A second one at the end of May gets into the streets, and fails too.",
      page: "Battle of Kontum",
    },
    {
      date: "1972-06-08",
      text: "Aircraft of South Vietnam drop napalm on Trang Bang by mistake, on soldiers and civilians. Phan Thi Kim Phuc, a girl of nine, is badly burned. The photograph is seen all over the world.",
      page: "Phan Thi Kim Phuc",
    },
    {
      date: "1972-06-18",
      text: "The siege of An Loc is over. A few days before, a helicopter with refugees from the town crashed, and all 47 on board died.",
      page: "Battle of An Lộc",
    },
    {
      date: "1972-06-28",
      text: "The South attacks across the My Chanh river, to win back Quang Tri.",
      page: "Second Battle of Quảng Trị",
    },
    {
      date: "1972-06-29",
      text: "The last American combat brigade leaves South Vietnam.",
      page: "196th Infantry Brigade (United States)",
    },
    {
      date: "1972-07-18",
      text: "Shells of the army of the North kill ten civilians in Hue. Ten others died there on 2 July.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-07-24",
      text: "The Secretary General of the United Nations says that American bombs hit the dikes of the North. The United States says that the damage is small and not meant.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-08-12",
      text: "The New York Times reports that civilians arrested in the South since April say they have been tortured.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-08-18",
      text: "Rockets fall on the air base at Da Nang and on the houses beside it. 27 civilians and an American airman are killed.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-09-09",
      text: "Fighters of the Viet Cong attack a camp of refugees near Da Nang, and kill 20 of them.",
      page: "1972 in the Vietnam War",
    },
    {
      date: "1972-09-16",
      text: "Marines of the South hold the citadel of Quang Tri again, after 81 days. Hardly a house in the town is left.",
      page: "Second Battle of Quảng Trị",
    },
  ],
  // After Wikipedia, read in December 2026. Its articles name their sources.
  korea: [
    {
      date: "1950-06-25",
      text: "The army of North Korea crosses the 38th parallel at dawn. The parallel has divided the country since 1945, and there had been fighting along it for a year.",
      page: "Korean War",
    },
    {
      date: "1950-06-27",
      text: "The Security Council of the United Nations asks its members to help South Korea. The Soviet Union is not at the table.",
      page: "United Nations Security Council Resolution 83",
    },
    {
      date: "1950-06-28",
      text: "The army of the South blows up the bridge over the Han at Seoul without a warning, while soldiers and police are on it. Between 200 and 800 people are said to have died. The army of the North takes the city that day.",
      page: "Hangang Bridge bombing",
    },
    {
      date: "1950-06-28",
      text: "North Korean soldiers kill patients, wounded soldiers and staff in the university hospital in Seoul. Estimates run from 700 to 900 dead.",
      page: "Seoul National University Hospital massacre",
    },
    {
      date: "1950-06-29",
      text: "American bombers attack Pyongyang for the first time. By the end of the war three quarters of the city are destroyed.",
      page: "Bombing of Pyongyang",
    },
    {
      date: "1950-07-01",
      text: "In these weeks police and soldiers of the South shoot people held as communists or as friends of communists, without a trial. Historians put the dead of this summer between 60,000 and 200,000.",
      page: "Bodo League massacre",
    },
    {
      date: "1950-07-05",
      text: "The first American battalion in Korea, about 540 men, is overrun by tanks near Osan.",
      page: "Battle of Osan",
    },
    {
      date: "1950-07-07",
      text: "The Security Council asks for one command under the United States. Sixteen countries send troops to it.",
      page: "United Nations Command",
    },
    {
      date: "1950-07-20",
      text: "Taejon falls after three days. General Dean is missing.",
      page: "Battle of Taejon",
    },
    {
      date: "1950-07-26",
      text: "From today to 29 July American soldiers and aircraft kill refugees at the railway bridge of No Gun Ri. South Korea has the names of 163 dead or missing, and most estimates are higher.",
      page: "No Gun Ri massacre",
    },
    {
      date: "1950-08-04",
      text: "The armies of the South and of the United Nations stand behind the Naktong, round Pusan.",
      page: "Battle of Pusan Perimeter",
    },
    {
      date: "1950-08-17",
      text: "North Korean soldiers shoot 41 American prisoners on a hill near Waegwan.",
      page: "Hill 303 massacre",
    },
    {
      date: "1950-09-01",
      text: "The army of the North attacks along the whole Naktong, and is stopped after two weeks.",
      page: "Great Naktong Offensive",
    },
    {
      date: "1950-09-10",
      text: "American aircraft burn part of the island of Wolmi off Inchon with napalm, to clear the way for the landing.",
      page: "Battle of Inchon",
    },
    {
      date: "1950-09-15",
      text: "Marines land at Inchon, far behind the front.",
      page: "Battle of Inchon",
    },
    {
      date: "1950-09-25",
      text: "The fight for Seoul goes from street to street until 28 September.",
      page: "Second Battle of Seoul",
    },
    {
      date: "1950-10-09",
      text: "After Seoul is taken back, police of the South kill people accused of helping the North. In a mine at Goyang they kill at least 153, from today to the end of the month.",
      page: "Goyang Geumjeong Cave massacre",
    },
    {
      date: "1950-10-17",
      text: "Killings of civilians begin in and round Sinchon, and last until 7 December. The North says that Americans killed 35,000 people there. Historians in the South say that Koreans of both camps did it.",
      page: "Sinchon Massacre",
    },
    {
      date: "1950-10-19",
      text: "The armies of the United Nations enter Pyongyang. In the same evening the first Chinese armies cross the Yalu.",
      page: "UN offensive into North Korea",
    },
    {
      date: "1950-10-25",
      text: "Chinese troops attack the South Koreans at Onjong.",
      page: "Battle of Onjong",
    },
    {
      date: "1950-11-01",
      text: "The Chinese beat an American cavalry regiment at Unsan, and then go back into the hills.",
      page: "Battle of Unsan",
    },
    {
      date: "1950-11-05",
      text: "From this week American bombers burn the towns between the front and the Yalu. By the end of the war 18 of the 22 large towns of the North are at least half destroyed.",
      page: "Bombing of North Korea",
    },
    {
      date: "1950-11-25",
      text: "The Chinese attack on the Chongchon, and the Eighth Army goes back.",
      page: "Battle of the Ch'ongch'on River",
    },
    {
      date: "1950-11-27",
      text: "The Chinese attack at the Changjin reservoir, which the Americans call Chosin. Thousands on both sides freeze.",
      page: "Battle of Chosin Reservoir",
    },
    {
      date: "1950-12-05",
      text: "The Eighth Army leaves Pyongyang. Many people flee to the south. By the summer of 1951 more than a million and a half have left the North.",
      page: "Korean War",
    },
    {
      date: "1950-12-07",
      text: "The game ends here, and the war does not. The armistice came on 27 July 1953, near the line where it began. About three million people had died, most of them civilians.",
      page: "Korean War",
    },
  ],
  // What there really was of this war: plans. Read in December 2026.
  canada: [
    {
      date: "1931-07-01",
      text: "In the real 1931 nobody marched today. The American plan lay in a safe, and both countries had other worries.",
      page: "War Plan Red",
    },
    {
      date: "1931-07-02",
      text: "Canada had once had a plan too. Defence Scheme No. 1 of 1921 sent flying columns over the border first, to win time until Britain could help. It was withdrawn in 1928.",
      page: "Defence Scheme No. 1",
    },
    {
      date: "1931-07-03",
      text: "Its author went to spy out Vermont in plain clothes. He found the people of Burlington affable, and thirsty: the United States were dry, and Canada was not.",
      page: "Defence Scheme No. 1",
    },
    {
      date: "1931-07-05",
      text: "The American planners wrote of taking Halifax with poison gas. It is not in this game.",
      page: "War Plan Red",
    },
    {
      date: "1931-07-12",
      text: "Canada's fleet in the Atlantic has just doubled in strength. The new destroyers Saguenay and Skeena were commissioned on 21 May and 10 June.",
      page: "HMCS Saguenay (D79)",
    },
    {
      date: "1931-08-02",
      text: "Red was the British Empire and Crimson was Canada. Other plans had Orange for Japan, Black for Germany and Green for Mexico.",
      page: "United States color-coded war plans",
    },
    {
      date: "1931-09-15",
      text: "The Royal Navy has a real crisis today, and no American in it. A thousand sailors at Invergordon refuse orders because of cuts in pay.",
      page: "Invergordon Mutiny",
    },
    {
      date: "1931-10-20",
      text: "Ottawa is spending less on its forces each year, not more. In December its chief of staff wrote that attacks across the border were no longer practicable.",
      page: "Andrew McNaughton",
    },
  ],
  // What really happened in these weeks, and why the landing did not. Read in December 2026.
  kyushu: [
    {
      date: "1945-11-01",
      text: "In the real 1945 no landing came today. Japan surrendered on 15 August, after atomic bombs on Hiroshima on 6 August and on Nagasaki, on this island, on 9 August, and after the Soviet Union declared war. Historians still debate what decided it.",
      page: "Debate over the atomic bombings of Hiroshima and Nagasaki",
    },
    {
      date: "1945-11-02",
      text: "Japan's plan was to arm civilians too, women and boys among them, with whatever there was, down to bamboo spears. They are not in this game.",
      page: "Volunteer Fighting Corps",
    },
    {
      date: "1945-11-03",
      text: "How many would have died here is disputed. Estimates made then and since run from tens of thousands to millions.",
      page: "Operation Downfall",
    },
    {
      date: "1945-11-04",
      text: "On 9 October a typhoon sank 12 American ships at Okinawa and drove 222 ashore. The fleet for Kyushu would have gathered there.",
      page: "Typhoon Louise (1945)",
    },
    {
      date: "1945-11-20",
      text: "The trial of the leaders of Nazi Germany begins at Nuremberg.",
      page: "Nuremberg trials",
    },
    {
      date: "1946-01-01",
      text: "The emperor of Japan says in public that he is not a living god.",
      page: "Humanity Declaration",
    },
    {
      date: "1946-01-19",
      text: "MacArthur sets up a court in Tokyo for the leaders of wartime Japan.",
      page: "International Military Tribunal for the Far East",
    },
  ],
  burma: [
    {
      date: "1944-03-08",
      text: "The 33rd Division crosses the Chindwin and goes round Tiddim.",
      page: "Operation U-Go",
    },
    {
      date: "1944-03-14",
      text: "The 17th Indian Division starts back to Imphal, and has to fight its way through.",
      page: "Battle of Imphal",
    },
    {
      date: "1944-03-15",
      text: "The 15th and 31st Divisions cross the Chindwin, with food for three weeks.",
      page: "Battle of Kohima",
    },
    {
      date: "1944-03-20",
      text: "Six Lees meet six Ha-Gos near Tamu, and destroy them.",
      page: "Battle of Imphal",
    },
    {
      date: "1944-03-26",
      text: "Indian paratroops leave Sangshak after six days. They have cost the Japanese a week.",
      page: "Battle of Sangshak",
    },
    {
      date: "1944-03-29",
      text: "The Japanese cut the road north of Imphal. From now on it lives on what aircraft bring.",
      page: "Battle of Imphal",
    },
    { date: "1944-04-06", text: "The siege of Kohima begins.", page: "Battle of Kohima" },
    {
      date: "1944-04-13",
      text: "Tanks climb Nungshigum, the hill above Imphal's airfield, and it is taken back.",
      page: "Battle of Imphal",
    },
    {
      date: "1944-04-18",
      text: "The garrison of Kohima is relieved. The fight for the ridge goes on.",
      page: "Battle of the Tennis Court",
    },
    {
      date: "1944-04-28",
      text: "The Gandhi Brigade attacks the airfield at Palel.",
      page: "Indian National Army",
    },
    {
      date: "1944-05-13",
      text: "The last Japanese are driven from Kohima Ridge. The monsoon has broken.",
      page: "Battle of Kohima",
    },
    {
      date: "1944-05-31",
      text: "Sato has had no food for his men. Against orders, he starts to take his division back.",
      page: "Kōtoku Satō",
    },
    {
      date: "1944-06-22",
      text: "Troops from Kohima and Imphal meet, and the road is open.",
      page: "Battle of Kohima",
    },
    {
      date: "1944-07-03",
      text: "Mutaguchi gives up. Of some 85,000 men on the Japanese side about 30,000 died, most of hunger and disease, many of them on the way back.",
      page: "Operation U-Go",
    },
  ],
  // After the articles named.
  finland: [
    {
      date: "1939-11-30",
      text: "The Soviet Union attacks Finland along the whole frontier, without a declaration of war. Bombers strike Helsinki in the morning and in the afternoon, and more than 90 people are killed, nearly all of them civilians.",
      page: "Bombing of Helsinki in World War II",
    },
    {
      date: "1939-12-01",
      text: "A government of Finnish communists is set up at Terijoki, just behind the front. Moscow says that it is at peace with this one.",
      page: "Finnish Democratic Republic",
    },
    {
      date: "1939-12-06",
      text: "The 7th Army has reached the main line of the Finns. On this day it tries to cross at Taipale.",
      page: "Battle of Taipale",
    },
    {
      date: "1939-12-07",
      text: "The 163rd Division takes Suomussalmi.",
      page: "Battle of Suomussalmi",
    },
    {
      date: "1939-12-11",
      text: "Colonel Siilasvuo's battalions cut the road from Raate to Suomussalmi.",
      page: "Battle of Suomussalmi",
    },
    {
      date: "1939-12-12",
      text: "Colonel Talvela's men beat the 139th Division at Tolvajärvi. It is the first Finnish victory in the open.",
      page: "Battle of Tolvajärvi",
    },
    {
      date: "1939-12-14",
      text: "The League of Nations expels the Soviet Union for the attack.",
      page: "League of Nations",
    },
    {
      date: "1939-12-16",
      text: "The 7th Army tries to break through at Summa with tanks. It fails, and stops before the end of the month.",
      page: "Battle of Summa",
    },
    {
      date: "1939-12-23",
      text: "The Finns attack on the Isthmus, with little artillery and few radios. They lose about 1,300 men and get nowhere.",
      page: "Winter War",
    },
    {
      date: "1939-12-25",
      text: "Soviet troops cross the ice of the Suvanto and dig in at Kelja. After two days nothing is left of them.",
      page: "Battle of Kelja",
    },
    {
      date: "1939-12-30",
      text: "The 163rd Division breaks up at Suomussalmi. Its men flee over the ice of Lake Kianta.",
      page: "Battle of Suomussalmi",
    },
    {
      date: "1940-01-07",
      text: "Semyon Timoshenko takes over the front on the Isthmus. He brings more guns and lets the troops practise on bunkers.",
      page: "Semyon Timoshenko",
    },
    {
      date: "1940-01-08",
      text: "The 44th Division is destroyed on the road to Raate, where its column was cut into pieces. Its commander reaches his own lines, and is tried and shot.",
      page: "Battle of Raate Road",
    },
    {
      date: "1940-01-16",
      text: "It is 43 degrees below zero on the Isthmus, colder than ever measured there. North of Ladoga, Soviet divisions sit in pockets that the Finns call mottis.",
      page: "fi:Motti",
    },
    {
      date: "1940-01-29",
      text: "Molotov lets it be known through Stockholm that he will talk to the government in Helsinki after all. That is the end of the one at Terijoki.",
      page: "Moscow Peace Treaty",
    },
    {
      date: "1940-02-01",
      text: "The great bombardment begins on the Isthmus, with 300,000 shells into the line in one day.",
      page: "Winter War",
    },
    {
      date: "1940-02-11",
      text: "The 123rd Division breaks through the bunkers at Lähde, near Summa.",
      page: "Battle of Summa",
    },
    {
      date: "1940-02-15",
      text: "Mannerheim lets II Corps go back to the second line.",
      page: "Mannerheim Line",
    },
    {
      date: "1940-02-16",
      text: "Finnish troops destroy what is left of Colonel Dolin's ski brigade near Kuhmo. It was to open the way to the 54th Division, which is cut off there.",
      page: "Battle of Kuhmo",
    },
    {
      date: "1940-02-26",
      text: "Six Finnish tanks attack at Honkaniemi, the only time in this war. Five are lost.",
      page: "Battle of Honkaniemi",
    },
    {
      date: "1940-03-04",
      text: "Soviet divisions cross the ice of the Bay of Viipuri and reach the road to Helsinki.",
      page: "Battle of Vyborg Bay (1940)",
    },
    {
      date: "1940-03-12",
      text: "Peace is signed in Moscow. Finland gives up the Isthmus with Viipuri, Ladoga Karelia, and land at Salla and Petsamo. More than 400,000 people, one in eight, leave their homes for good.",
      page: "Evacuation of Finnish Karelia",
    },
    {
      date: "1940-03-13",
      text: "The guns stop at eleven in the morning. Some 25,000 Finnish soldiers are dead or missing, and more than 120,000 Soviet ones. Bombs have killed nearly 1,000 civilians.",
      page: "Winter War",
    },
  ],
};
const DAY = 86400000;
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

type Span = { from: string; to: string };
export type Week = {
  /** Its first day, counted from the first day of the campaign. Below zero when it began before that. */
  day: number;
  /** Its turn in the whole war, or null without numbers. */
  turn: number | null;
};
/** Every week of a campaign, and how many turns the whole war has. */
export function weeks(theatre: string, { from, to }: Span) {
  const numbers = NUMBERINGS[theatre];
  const since = numbers ? between(numbers.first, from) : 0;
  const start = numbers ? -(((since % 7) + 7) % 7) : 0;
  const list: Week[] = [];
  for (let day = start; day <= between(from, to); day += 7) {
    const turn = numbers ? (since + day) / 7 + 1 : 0;
    list.push({ day, turn: numbers && turn > 0 && turn <= numbers.turns ? turn : null });
  }
  return { list, turns: numbers?.turns ?? 0, last: between(from, to) };
}
/** What happened in the real war during a campaign, by day from its start. */
export function past(theatre: string, { from, to }: Span) {
  return (HISTORY[theatre] ?? [])
    .filter((p) => p.date >= from && p.date <= to)
    .map((p) => ({ ...p, day: between(from, p.date) }));
}
