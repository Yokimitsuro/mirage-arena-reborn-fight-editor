// Where each one stands in a map: the boss in the middle of the places of the enemies, as the
// game puts who comes alone, and the first player.
import { mapFile } from "./names.js";
import { server } from "./server.js";
import { store } from "./store.js";

const FAR = 10;                  // Of a player that the map does not place.
const known = new Map();

// {boss, player: [x, y, z, turn], players, enemies: [[x, y, z, turn]], homes: {code: the place of a boss in his room}}
export function placesOf(map) {
  const id = `${store.mod?.folder} ${map.number}`;
  if (!known.has(id)) {
    const nobody = { players: [], enemies: [] };
    known.set(id, server("places", { map: mapFile(map.number) }).catch(() => nobody).then(standing));
  }
  return known.get(id);
}

function standing({ players, enemies, homes = {} }) {
  const middle = k => enemies.reduce((sum, place) => sum + place[k], 0) / enemies.length;
  const boss = enemies.length ? [0, 1, 2].map(middle) : [0, 0, 0];
  const player = players[0] ?? [boss[0], boss[1], boss[2] + FAR, Math.PI];
  const turn = Math.atan2(player[0] - boss[0], player[2] - boss[2]);
  return { boss: [...boss, turn], player, players: players.length ? players : [player], enemies, homes };
}

export function forgetPlaces() {
  known.clear();
}
export async function floorOf(map) {
  return (await placesOf(map)).boss.slice(0, 3);
}
