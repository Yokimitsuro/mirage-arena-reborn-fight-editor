// Where each one stands in a map: the boss in the middle of the places of the enemies, as the
// game puts who comes alone, and the first player.
import { server, store } from "./store.js";
import { mapFile } from "./names.js";

const known = new Map();
export function placesOf(map) {            // {boss: [x, y, z, turn], player: [x, y, z, turn], players}
  const id = `${store.mod?.folder} ${map.number}`;
  if (!known.has(id)) known.set(id, server("places", { map: mapFile(map.number) }).catch(() => ({ players: [], enemies: [] })).then(({ players, enemies }) => {
    const boss = enemies.length ? [0, 1, 2].map(k => enemies.reduce((sum, place) => sum + place[k], 0) / enemies.length) : [0, 0, 0];
    const player = players[0] ?? [boss[0], boss[1], boss[2] + 10, Math.PI];
    return { boss: [...boss, Math.atan2(player[0] - boss[0], player[2] - boss[2])], player, players: players.length ? players : [player], enemies };
  }));
  return known.get(id);
}
export function forgetPlaces() {
  known.clear();
}
export const floorOf = async map => (await placesOf(map)).boss.slice(0, 3);
