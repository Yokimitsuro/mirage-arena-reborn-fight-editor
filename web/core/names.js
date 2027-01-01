// Who and what there is: the game's, by FightKit's tables, and the mod's own.
import { plain } from "../formats/text.js";
import { store } from "./store.js";

export const bossesOwn = () => Object.entries(store.mod?.bosses ?? {});
export const mapsOwn = () => Object.entries(store.mod?.maps ?? {});
export const mapNames = () => [...Object.keys(store.tables.maps), ...mapsOwn().map(([name]) => name)];      // Those to choose from.

const lookup = (rows, name) => rows.find(([known, code]) => plain(known) === plain(name) || String(code) === plain(name));
const twoDigits = number => String(number).padStart(2, "0");

// ---- who fights

// {name, code, kind: own | enemy | arena | story} or null.
export function fighter(name) {
  const { enemies, arenaBosses, storyBosses } = store.tables;
  const kinds = {
    own: bossesOwn(), enemy: Object.entries(enemies), arena: Object.entries(arenaBosses), story: Object.entries(storyBosses),
  };
  for (const [kind, rows] of Object.entries(kinds)) {
    const found = lookup(rows, name);
    if (found) return { name: found[0], code: found[1], kind };
  }
  return null;
}
export const takesScript = who => who?.kind === "story" || who?.kind === "own";
export const isBoss = who => Boolean(who) && who.kind !== "enemy";

// Who has to be by himself in his round, and the map where he fights if it can be no other.
export const fillsRound = who => store.tables.fillRound.includes(who?.code);
export function roomOf(who) {
  const own = store.tables.roomOf[who?.code];
  return Object.entries(store.tables.rooms).find(([, number]) => number === own)?.[0];
}

const NO_MOVES = { attacks: [], answers: [], shots: [], motions: [], numbers: {} };
export const movesOf = code => store.mod?.moves[code] ?? store.tables.moves[code] ?? NO_MOVES;

// ---- where

// {name, number, own} or null.
export function mapNamed(name) {
  const own = lookup(mapsOwn(), name);
  const known = own ?? lookup(Object.entries({ ...store.tables.maps, ...store.tables.rooms }), name);
  return known ? { name: known[0], number: Number(known[1]), own: Boolean(own) } : null;
}
// A picture can be that of any map, by its number.
export function mapPictured(name) {
  return mapNamed(name) ?? (/^\d+$/.test(name) ? { name, number: Number(name), own: false } : null);
}
export const mapFile = number => `vs${twoDigits(number)}`;

// ---- the game's pictures of its missions: ar_<n> and arbg_<n>, as FightPack.h has them

const FACES = { m08: 3, b01: 6, b10: 1, b11: 5, b12: 9, b13: 12, b40: 2, b50: 4, b71: 7, b81: 15, b82: 16, b83: 13, b90: 10 };
const PLACES = [0, 0, 8, 1, 0, 7, 0, 0, 2, 3, 4, 0, 9, 5, 6, 0, 11, 10, 10, 0, 9];      // The next ones are the mod's own.

export const facePicture = code => FACES[code] ? `ar_${twoDigits(FACES[code])}` : null;
export const placePicture = number => PLACES[number] ? `arbg_${twoDigits(PLACES[number])}` : null;
