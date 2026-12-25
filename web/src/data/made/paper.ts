// Made by tools/pages.mjs from data/*/page/paper.toml. Change that file, not this one.
import type { Paper } from "../paper.ts";

export const OWN_PAPERS: Record<string, Paper[]> = {
  "africa": [{"side":0,"style":"italian","name":"Il Corriere della Pasta","english":"The Pasta Courier","motto":["Tutte le notizie, al dente","All the news, al dente"],"price":["Centesimi 30","Thirty centesimi"],"over":["Il Quartier Generale delle Forze Armate comunica","The Headquarters of the Armed Forces announces"]}],
  "canada": [{"side":0,"style":"american","name":"The Yankee Lantern","motto":"Fair and warmer in all editions","price":"Two cents","over":"Bulletin"},{"side":1,"style":"british","name":"The Dominion Beaver","motto":"Busy since 1867","price":"Two cents","over":"From the Department of National Defence"}],
  "falklands": [{"side":0,"style":"british","name":"The Landing Force Bulletin","motto":"News of the war","price":"Free to the troops","over":"From headquarters","sober":true},{"side":1,"style":"american","name":"The Garrison Bulletin","motto":"News of the war","price":"Free to the troops","over":"From headquarters","sober":true}],
  "finland": [{"side":0,"style":"american","name":"The Leningrad Front Bulletin","motto":"News of the war","price":"Free to the troops","over":"From the staff of the Leningrad Military District","sober":true},{"side":1,"style":"british","name":"The Karelian Messenger","motto":"News of the war","price":"Free to the troops","over":"From headquarters","sober":true}],
  "luzon": [{"side":1,"style":"american","name":"The Manila Bay Messenger","motto":"News of the war","price":"Free to the troops","over":"From headquarters","sober":true}],
  "normandy": [{"side":0,"style":"american","name":"The Beachhead Dispatch","motto":"News of the war","price":"Free to the troops","over":"From headquarters","sober":true},{"side":1,"style":"german","name":"Bericht aus der Normandie","english":"Report from Normandy","motto":["Nachrichten von der Front","News from the front"],"price":["Kostenlos an die Truppe","Free to the troops"],"over":["Das Oberkommando gibt bekannt","The High Command announces"],"sober":true}],
};
