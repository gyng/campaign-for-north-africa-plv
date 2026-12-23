// Photographs of the commanders of the later campaigns, by name. All from Wikimedia Commons.
import type { Photo } from "./people.ts";

const FILE = "https://commons.wikimedia.org/wiki/File:";
const photo = (file: string, credit: string, licence: string, source: string): Photo => ({
  file: `${file}.webp`,
  credit,
  licence,
  source: FILE + source,
});
const PD = "Public domain";

export const PHOTOS: Record<string, Photo> = {
  "Bernard Montgomery": photo(
    "montgomery",
    "Edward Malindine (attributed) / Imperial War Museums, TR 1036",
    PD,
    "General_Sir_Bernard_Montgomery_in_England,_1943_TR1036_(cropped).jpg",
  ),
  "Claude Auchinleck": photo(
    "auchinleck",
    "Cecil Beaton / Imperial War Museums",
    PD,
    "Claude_Auchinleck_Cecil_Beaton_photo.jpg",
  ),
  "Rodolfo Graziani": photo(
    "graziani",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "Marshal_Rodolfo_Graziani_potrait.jpg",
  ),
  "Leslie Morshead": photo(
    "morshead",
    "G. Silk / Australian War Memorial, 009517",
    PD,
    "Morshead_(AWM_009517).jpg",
  ),
  "Bernard Freyberg": photo(
    "freyberg",
    "Archives New Zealand",
    "CC BY-SA 2.0",
    "General_Freyberg_(cropped).jpg",
  ),
  "Pierre Kœnig": photo(
    "koenig",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "Marie-Pierre_K%C5%93nig.jpg",
  ),
  "Jock Campbell": photo(
    "campbell",
    "G. Keating, No 1 Army Film & Photographic Unit / Imperial War Museums, E 8263",
    PD,
    "JockCampbell.jpg",
  ),
  "Frank Messervy": photo(
    "messervy",
    "No 9 Army Film & Photographic Unit / Imperial War Museums, IND 3143",
    PD,
    "British_Generals_1939-1945_IND3143.jpg",
  ),
  "Hendrik Klopper": photo("klopper", "South African National War Museum", PD, "MajGenHBKlopper.JPG"),
  "Johann von Ravenstein": photo(
    "ravenstein",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "General_Von_Ravenstein_1942_(cropped).jpg",
  ),
  "Arthur Allen": photo(
    "allen",
    "Matson Collection / Library of Congress",
    PD,
    "Arthur_Samuel_Allen_in_Palestine,_February_1940.jpg",
  ),
  "Horace Robertson": photo(
    "robertson",
    "Bert Winter, RAAF / Burnie Regional Museum",
    PD,
    "Japanese_surrender_in_New_Guinea,_WW2,_1945,_Horace_Robertson.jpg",
  ),
  "Gustav von Vaerst": photo(
    "vaerst",
    "Valtingojer / Narodowe Archiwum Cyfrowe",
    PD,
    "Gustav_von_V%C3%A4rst_(cropped).jpg",
  ),
  "Ronald Scobie": photo(
    "scobie",
    "Tanner, War Office / Imperial War Museums, TR 2736",
    PD,
    "The_Second_World_War-_Personalities_TR2736_(cropped).jpg",
  ),
  "George Brink": photo("brink", "South African National War Museum", PD, "GenGBrink.JPG"),
  "Isaac de Villiers": photo(
    "villiers",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "Isaac_Pierre_de_Villiers.jpg",
  ),
  "Stanley Savige": photo("savige", "Unknown photographer, by way of Wikimedia Commons", PD, "Savige.jpg"),
  "Thomas Rees": photo(
    "rees",
    "Taylor, No 9 Army Film & Photographic Unit / Imperial War Museums, SE 3257",
    PD,
    "The_War_in_the_Far_East-_the_Burma_Campaign_1941-1945_SE3257.jpg",
  ),
  "Georg von Bismarck": photo(
    "bismarck",
    "Bundesarchiv, Bild 101I-784-0232-37A / Otto / CC-BY-SA 3.0",
    "CC BY-SA 3.0 DE",
    "Bundesarchiv_Bild_101I-784-0232-37A,_Nordafrika,_Erwin_Rommel,_Georg_v._Bismarck.jpg",
  ),
  "Giuseppe de Stefanis": photo(
    "stefanis",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "Giuseppe_De_Stefanis.jpg",
  ),
  "Douglas Wimberley": photo(
    "wimberley",
    "Lockyear, War Office / Imperial War Museums, H 7363",
    PD,
    "Douglas_Neil_Wimberley_in_Inverness,_17_February_1941_IWM_H_7363_(cropped).jpg",
  ),
  "Bernhard Ramcke": photo(
    "ramcke",
    "Bundesarchiv, Bild 101I-548-0725-28 / Stocker / CC-BY-SA 3.0, cropped by MisterBee1966",
    "CC BY-SA 3.0 DE",
    "Bundesarchiv_Bild_101I-548-0725-28,_Nordafrika,_Bernhard-Hermann_Ramcke_(cropped).jpg",
  ),
  "Heinz von Randow": photo(
    "randow",
    "Ovrandow, Wikimedia Commons",
    "CC BY-SA 3.0",
    "Portrait_of_Heinz_von_Randow.jpeg",
  ),
  "Mario Balotta": photo(
    "balotta",
    "Amb2102, Wikimedia Commons",
    "CC BY-SA 4.0",
    "Mario_Balotta_in_alta_uniforme.jpg",
  ),
  "Tomoyuki Yamashita": photo(
    "yamashita",
    "Unknown Japanese Army photographer",
    PD,
    "Yamashita_Tomoyuki.jpg",
  ),
  "Arthur Percival": photo(
    "percival",
    "Official photographer / Imperial War Museums, K 652",
    PD,
    "Lieutenant_General_Arthur_Percival_(cropped).jpg",
  ),
  "Hideo Iwakuro": photo(
    "iwakuro",
    "Unknown photographer, by way of Wikimedia Commons",
    PD,
    "Iwakuro_Hideo.jpg",
  ),
  "Harold Taylor": photo(
    "taylor",
    "Unknown photographer / Australian War Memorial, 005512",
    PD,
    "BrigHBTaylor_1941-005512.jpg",
  ),
};
