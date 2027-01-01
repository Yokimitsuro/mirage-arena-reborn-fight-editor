// Who and what there is: the game's, by FightKit's tables, and the mod's own.
import { store } from "./store.js";
import { plain } from "./text.js";

export function bossesOwn() {
  return Object.entries(store.mod?.bosses ?? {});
}
export function mapsOwn() {
  return Object.entries(store.mod?.maps ?? {});
}

const lookup = (rows, name) => rows.find(([known, code]) => plain(known) === plain(name) || String(code) === plain(name));

// {name, code, kind: enemy | arena | story | own} or null.
export function fighter(name) {
  const { enemies, arenaBosses, storyBosses } = store.tables;
  for (const [kind, rows] of [["own", bossesOwn()], ["enemy", Object.entries(enemies)], ["arena", Object.entries(arenaBosses)], ["story", Object.entries(storyBosses)]]) {
    const found = lookup(rows, name);
    if (found) return { name: found[0], code: found[1], kind };
  }
  return null;
}
export const takesScript = who => who?.kind === "story" || who?.kind === "own";
export const isBoss = who => Boolean(who) && who.kind !== "enemy";

// Who has to be by himself in his round, and the map where he fights if it can be no other.
export const fillsRound = who => store.tables.fillRound.includes(who?.code);
export const roomOf = who => Object.entries(store.tables.rooms).find(([, number]) => number === store.tables.roomOf[who?.code])?.[0];

// {name, number, own}
export function mapNamed(name) {
  const own = lookup(mapsOwn(), name), known = own ?? lookup(Object.entries({ ...store.tables.maps, ...store.tables.rooms }), name);
  return known ? { name: known[0], number: Number(known[1]), own: Boolean(own) } : null;
}
// A picture can be that of any map, by its number.
export const mapPictured = name => mapNamed(name) ?? (/^\d+$/.test(name) ? { name, number: Number(name), own: false } : null);
export const mapFile = number => `vs${String(number).padStart(2, "0")}`;

export function movesOf(code) {
  return store.mod?.moves[code] ?? store.tables.moves[code] ?? { attacks: [], answers: [], shots: [], motions: [], numbers: {} };
}

// The numbers of the game's pictures of its missions (ar_<n> and arbg_<n>), as FightPack.h has them.
const FACES = { m08: 3, b01: 6, b10: 1, b11: 5, b12: 9, b13: 12, b40: 2, b50: 4, b71: 7, b81: 15, b82: 16, b83: 13, b90: 10 };
const PLACES = [0, 0, 8, 1, 0, 7, 0, 0, 2, 3, 4, 0, 9, 5, 6, 0, 11, 10, 10, 0, 9];      // The next ones are the mod's own.
const twoDigits = number => String(number).padStart(2, "0");
export const facePicture = code => FACES[code] ? `ar_${twoDigits(FACES[code])}` : null;
export const placePicture = number => PLACES[number] ? `arbg_${twoDigits(PLACES[number])}` : null;

export function filesOf(ending) {
  return Object.keys(store.mod?.texts ?? {}).filter(name => name.toLowerCase().endsWith(ending));
}
// The fights that name a file, or an effect.
export function usersOf(name) {
  const [stem, ending] = [name.slice(0, name.lastIndexOf(".")), name.slice(name.lastIndexOf("."))];
  const wanted = ending === ".effect" ? new RegExp(`^\\s*effects\\s*:.*\\b${stem}\\b`, "im") : new RegExp(`^[^#:\\n]*:\\s*${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*(#|$)`, "im");
  return filesOf(".txt").filter(fight => wanted.test(store.mod.texts[fight]));
}
