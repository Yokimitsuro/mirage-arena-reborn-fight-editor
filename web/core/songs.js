// The songs: the game's, by their titles, and the author's own, which are files of the mod.
import { plain } from "../formats/text.js";
import { stemOf } from "./files.js";
import { fighter } from "./names.js";
import { request } from "./server.js";
import { store } from "./store.js";

const addressOf = which => `/song?name=${encodeURIComponent(which)}`;
const titles = () => Object.values(store.tables.songs).flatMap(Object.entries);
const DECLARED = "song ", NOT_ONE = "song files";      // "song Night: night.ogg"; and a line that the last step writes.

export const songTitle = file => stemOf(file).replace(/_/g, " ");

// Those of the author's that a fight can have: [[what its text says, what one reads]].
export function songsOwn(text) {
  const declared = text.all().filter(({ key }) => key.startsWith(DECLARED) && key !== NOT_ONE);
  const files = new Set(declared.map(({ value }) => value));
  return [
    ...declared.map(({ at }) => text.wordOf(at).trim().slice(DECLARED.length).trim()).map(name => [name, name]),
    ...Object.keys(store.mod.songs).filter(file => !files.has(file)).map(file => [file, songTitle(file)]),
  ];
}

// The bosses whose songs can be asked for by their names, but those whose song is called as they are.
export function songsOfBosses() {
  const { arenaBosses, storyBosses } = store.tables, known = new Set(titles().map(([title]) => plain(title)));
  return Object.keys({ ...arenaBosses, ...storyBosses }).filter(name => !known.has(plain(name)));
}

// What a text asks for: {value: as the page has it, sound: what is heard, a number or a file of the mod's}, or null.
export function songOf(text, value) {
  const own = songsOwn(text).find(([name]) => plain(name) === plain(value)), number = /^\d+$/.test(value) ? Number(value) : 0;
  if (own) return { value: own[0], sound: text.get(DECLARED + plain(own[0])) || own[0] };
  const title = titles().find(([name, its]) => plain(name) === plain(value) || its === number);
  if (title) return { value: title[0], sound: title[1] };
  const boss = fighter(value), sound = store.tables.songOf[boss?.code];
  return sound ? { value: boss.name, sound } : null;
}

export async function sendSong(name, bytes) {
  await request(addressOf(name), { method: "POST", body: bytes });
}

// ---- hearing one, before it is chosen

let now = null;                            // {which, audio, told}

export const isHeard = which => now?.which === which;
export function silence() {
  const last = now;
  now = null;
  last?.audio.pause();
  if (last?.audio.src) URL.revokeObjectURL(last.audio.src);
  last?.told();
}
// told(): it is not heard any more.
export async function hear(which, told) {
  silence();
  const mine = now = { which, told, audio: new Audio() };
  try {
    const bytes = await (await request(addressOf(which))).blob();
    if (now !== mine) return;
    mine.audio.src = URL.createObjectURL(bytes);
    mine.audio.onended = silence;
    await mine.audio.play();
  } catch (wrong) {
    if (now !== mine) return;              // Another one, or none, was asked for meanwhile.
    silence();
    throw wrong;
  }
}
