// What the newspapers of 1931 advertise in War Plan Red, and their small notices. All firms are made up. America was dry
// and Canada was not, and both were poor.
import type { Advert } from "./goods.ts";
import type { Style } from "./paper.ts";
import type { Notice } from "./tongues.ts";

export const GOODS_1931: Partial<Record<Style, Advert[]>> = {
  american: [
    {
      kit: "framed",
      art: "wireless",
      firm: "Aeolus Radio",
      line: "The war in your parlor",
      text: "Seven tubes in a walnut cabinet. Down payment small, neighbors many.",
      price: "$59.50",
    },
    {
      kit: "star",
      art: "bottle",
      firm: "Nearly Beer",
      line: "Half of one per cent",
      text: "It foams like the real thing. That is all that the law allows us to say.",
      price: "5¢",
    },
    {
      kit: "key",
      art: "boot",
      firm: "Marchwell",
      line: "Made in Massachusetts",
      text: "Guard officers' boots at old prices. Will walk to Montreal, if asked.",
      price: "$4.85",
    },
    {
      kit: "lean",
      art: "lorry",
      firm: "Prairie Flyer Trucks",
      line: "Six cylinders for the price of four",
      text: "One and a half tons. The Army is looking at one. You may too.",
      price: "$595",
    },
    {
      kit: "black",
      art: "razor",
      firm: "Keenedge",
      line: "Look like a man with a job",
      text: "Ten blades to the pack. A clean chin costs less than a new suit.",
      price: "10¢",
    },
    {
      kit: "framed",
      art: "cup",
      firm: "Mudlark Coffee",
      line: "Good to the last drop but one",
      text: "Roasted on Monday, in your store by Wednesday.",
      price: "29¢",
    },
    {
      kit: "rings",
      art: "plate",
      firm: "Mother Tuttle's Beans",
      line: "Boston's own",
      text: "Baked in a brick oven with pork and molasses. Heat, or do not.",
    },
  ],
  british: [
    {
      kit: "framed",
      art: "bottle",
      firm: "Old Portage Rye",
      line: "Not for sale south of the river",
      text: "Seven years in oak. Visitors from Detroit are kindly asked to form a line.",
    },
    {
      kit: "key",
      art: "boot",
      firm: "Muskeg & Sons",
      line: "Boots for a country of this size",
      text: "Double soles, laced to the knee. The militia has asked about our prices.",
      price: "$5.50",
    },
    {
      kit: "star",
      art: "lamp",
      firm: "Northern Light",
      line: "In case of trouble at Niagara",
      text: "Oil lamps and wicks. No power station needed.",
      price: "95¢",
    },
    {
      kit: "black",
      art: "cup",
      firm: "Camel & Kettle",
      line: "The tea that stays loyal",
      text: "Blended in Halifax. Nobody has thrown it into a harbour yet.",
      price: "60¢ a pound",
    },
    {
      kit: "lean",
      art: "umbrella",
      firm: "Blanket Point Outfitters",
      line: "Winter always comes",
      text: "Wool coats with four stripes. Buy in July and be glad in November.",
      price: "$12",
    },
    {
      kit: "framed",
      art: "wireless",
      firm: "Aeolus Radio",
      line: "Hear the Old Country",
      text: "Six valves. London on a clear night, Buffalo whether you like it or not.",
      price: "$69",
    },
    {
      kit: "black",
      art: "soap",
      firm: "Lathermoor",
      line: "It lathers in lake water",
      text: "One cake lasts a camp of nine days.",
      price: "8¢",
    },
  ],
};

export const NOTICES_1931: Partial<Record<Style, Notice[]>> = {
  american: [
    ["Ball game", "Saturday at three, Guard against Regulars. Bring your own ball, times are hard."],
    ["Lost", "One horse, bay, answers to Sergeant. So does the sergeant."],
    ["Tourists", "The summer hotels at Montreal are closed to guests with rifles."],
    ["Correction", "Canada is not a state. We regret the error."],
    ["For rent", "Cabin on Lake Champlain. Quiet until lately."],
    ["Wanted", "Road maps of Quebec. Those at the filling station are sold out."],
    ["To our readers", "This paper is large enough for a man and his dog to sleep under."],
    ["Bridge", "Four players sought for evenings at Plattsburg. The other kind is being watched."],
  ],
  british: [
    ["Militia", "Men who have the regiment's boots from last summer's camp are asked to come back in them."],
    ["Lost", "One border post, north of Rouses Point. The finder may keep the paint."],
    ["Bridges", "Please do not stop on them. Somebody may be waiting to blow them up."],
    ["Correction", "The moose in last week's photograph was not the colonel's. We regret the error."],
    [
      "To visitors",
      "Guests from the United States should report to a hotel, or to the police, whichever is nearer.",
    ],
    ["Blueberries", "Pickers wanted near Moncton. No experience, some courage."],
    ["Chess", "White to move and win in three. The solution came by way of New York, and is late."],
    ["Regatta", "Halifax Harbour is closed to sailing boats until the Navy has finished with it."],
  ],
};
