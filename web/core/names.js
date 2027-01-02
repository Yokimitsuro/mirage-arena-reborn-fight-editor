// Who and what there is: the game's, by FightKit's tables, and the mod's own.
import { plain } from "../formats/text.js";
import { store } from "./store.js";

export const bossesOwn = () => Object.entries(store.mod?.bosses ?? {});
export const enemiesOwn = () => Object.entries(store.mod?.enemies ?? {});
export const mapsOwn = () => Object.entries(store.mod?.maps ?? {});
// Those to choose from.
export const mapNames = () => [
  ...Object.keys(store.tables.maps), ...Object.keys(store.tables.storyRooms), ...mapsOwn().map(([name]) => name),
];

const lookup = (rows, name) => rows.find(([known, code]) => plain(known) === plain(name) || String(code) === plain(name));
const twoDigits = number => String(number).padStart(2, "0");

// ---- who fights

// {name, code, kind: own | ownEnemy | enemy | arena | story} or null.
export function fighter(name) {
  const { enemies, arenaBosses, storyBosses } = store.tables;
  const kinds = {
    own: bossesOwn(), ownEnemy: enemiesOwn(), enemy: Object.entries(enemies), arena: Object.entries(arenaBosses),
    story: Object.entries(storyBosses),
  };
  for (const [kind, rows] of Object.entries(kinds)) {
    const found = lookup(rows, name);
    if (found) return { name: found[0], code: found[1], kind };
  }
  return null;
}
export const takesScript = who => who?.kind === "story" || who?.kind === "own";
export const isOwn = who => who?.kind === "own" || who?.kind === "ownEnemy";
export const isBoss = who => Boolean(who) && who.kind !== "enemy" && who.kind !== "ownEnemy";
// Whether he comes in with a scene by himself. Those of the author's need to be given one.
export const isPresented = who => store.tables.presented.includes(who?.code);

// Who has to be by himself in his round, and who cannot be twice in one.
export const fillsRound = who => store.tables.fillRound.includes(who?.code);
export const goesOnce = who => store.tables.onceInARound.includes(who?.code);
// The map where he fights, if it can be no other: one of the Arena's, where his is the whole fight, or one of the
// story's, where he is for that round and others may come with him.
const roomIn = rooms => who => {
  const own = store.tables.roomOf[who?.code];
  return Object.entries(rooms()).find(([, number]) => number === own)?.[0];
};
export const roomOf = roomIn(() => store.tables.rooms);
export const storyRoomOf = roomIn(() => store.tables.storyRooms);
// Who has to be there for somebody to come: {name, code, kind} or null.
export const goesWith = who => fighter(store.tables.goesWith[who?.code] ?? "");

const NO_MOVES = { attacks: [], answers: [], shots: [], motions: [], numbers: {} };
export const movesOf = code => store.mod?.moves[code] ?? store.tables.moves[code] ?? NO_MOVES;

// ---- where

// {name, number, own} or null.
export function mapNamed(name) {
  const own = lookup(mapsOwn(), name);
  const known = own ?? lookup(Object.entries({ ...store.tables.maps, ...store.tables.rooms, ...store.tables.storyRooms }), name);
  return known ? { name: known[0], number: Number(known[1]), own: Boolean(own) } : null;
}
// A picture can be that of any map, by its number.
export function mapPictured(name) {
  return mapNamed(name) ?? (/^\d+$/.test(name) ? { name, number: Number(name), own: false } : null);
}
export const mapFile = number => store.tables.roomFiles[number] ?? `vs${twoDigits(number)}`;

// ---- the game's pictures of its missions: ar_<n> and arbg_<n>, as FightPack.h has them

const FACES = { m08: 3, b01: 6, b10: 1, b11: 5, b12: 9, b13: 12, b40: 2, b50: 4, b71: 7, b81: 15, b82: 16, b83: 13, b90: 10 };
const PLACES = [0, 0, 8, 1, 0, 7, 0, 0, 2, 3, 4, 0, 9, 5, 6, 0, 11, 10, 10, 0, 9];      // The next ones are the mod's own.
const PLACES_OF_ROOMS = { 101: 4, 102: 15, 103: 2, 104: 5, 105: 3 };

export const facePicture = code => FACES[code] ? `ar_${twoDigits(FACES[code])}` : null;
export function placePicture(number) {
  const picture = PLACES_OF_ROOMS[number] ?? PLACES[number];
  return picture ? `arbg_${twoDigits(picture)}` : null;
}
