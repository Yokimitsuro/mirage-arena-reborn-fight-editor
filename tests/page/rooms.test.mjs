// The bosses of the story who fight only in their own room.
import assert from "node:assert/strict";
import { test } from "node:test";
import { fighter, goesOnce, goesWith, mapFile, mapNames, mapNamed, placePicture, roomOf, storyRoomOf } from "../../web/core/names.js";
import { store } from "../../web/core/store.js";
import { Text } from "../../web/formats/text.js";
import { addRoundOf, bossAtHome, putAtHome } from "../../web/pages/fight/at-home.js";
import { roundsOf } from "../../web/formats/fight.js";

store.tables = {
  enemies: { Flood: "m01ex00" }, arenaBosses: { "Iron Imprisoner IV": "b01vs00" },
  storyBosses: { "Maleficent Dragon": "b03sb00", "Captain Hook": "b01pp00", "The Crocodile": "b02pp00", Vanitas: "b20ex00" },
  maps: { Arena: 11, Summit: 9 }, rooms: { Jail: 16 }, roomOf: { b01vs00: 16, b03sb00: 101, b02pp00: 105 },
  storyRooms: { "Forbidden Mountain": 101, Cove: 105 }, roomFiles: { 101: "sb10", 105: "pp01" },
  onceInARound: ["b02pp00", "b03sb00"], goesWith: { b02pp00: "b01pp00" }, fillRound: [],
};
store.mod = { maps: {}, bosses: {}, enemies: {} };
const lines = text => String(text).trim().split("\n");

test("who fights only in a room of the story, and where that is", () => {
  const dragon = fighter("maleficent dragon");
  assert.deepEqual([storyRoomOf(dragon), roomOf(dragon), goesOnce(dragon)], ["Forbidden Mountain", undefined, true]);
  assert.deepEqual([roomOf(fighter("Iron Imprisoner IV")), storyRoomOf(fighter("Iron Imprisoner IV"))], ["Jail", undefined]);
  assert.deepEqual([storyRoomOf(fighter("Vanitas")), goesOnce(fighter("Vanitas")), storyRoomOf(null)], [undefined, false, undefined]);
  assert.deepEqual([goesWith(fighter("The Crocodile")).name, goesWith(dragon)], ["Captain Hook", null]);
  assert.deepEqual([mapFile(101), mapFile(9), placePicture(101)], ["sb10", "vs09", "arbg_04"]);
  assert.ok(mapNames().includes("Cove") && mapNamed("cove").number === 105);
});

test("his round goes to his room, and the first one takes the fight there", () => {
  const text = new Text("name: A\nmap: Arena\n");
  addRoundOf(text, "Maleficent Dragon");
  assert.deepEqual(lines(text), ["name: A", "map: Forbidden Mountain", "round: Maleficent Dragon"]);
  addRoundOf(text, "The Crocodile");
  assert.deepEqual(lines(text).slice(3), ["round: Captain Hook, The Crocodile", "round map: Cove"]);
  assert.equal(bossAtHome(roundsOf(text)[1]).room, "Cove");
  text.set("map", "Arena");
  putAtHome(text);
  assert.deepEqual(roundsOf(text).map(round => round.own["round map"]?.value), ["Forbidden Mountain", "Cove"]);
  text.set("map", "Cove");
  putAtHome(text);
  assert.deepEqual(roundsOf(text).map(round => round.own["round map"]?.value), ["Forbidden Mountain", undefined]);
});

test("the others' rounds stay where they were", () => {
  const text = new Text("name: A\nmap: Arena\nround: Flood\nround map: Summit\n");
  addRoundOf(text, "Vanitas");
  assert.deepEqual(lines(text), ["name: A", "map: Arena", "round: Flood", "round map: Summit", "round: Vanitas"]);
});
