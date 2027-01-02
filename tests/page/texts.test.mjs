// The texts of a fight, and how they change.
import assert from "node:assert/strict";
import { test } from "node:test";
import { addRound, copyRound, moveRound, removeRounds, roundsOf, setOfRound, setRound } from "../../web/formats/fight.js";
import { Text, readRound, writeRound } from "../../web/formats/text.js";

test("a change leaves the rest of a text as it was", () => {
  const written = "# Mine\r\nName : One    # its name\r\n\r\nround: Flood\r\n\r\n", text = new Text(written);
  assert.equal(String(text), written);
  text.set("name", "Another one").set("stars", "3", ["name"]);
  assert.equal(String(text), "# Mine\r\nName: Another one  # its name\r\nstars: 3\r\n\r\nround: Flood\r\n\r\n");
  text.set("stars", "");
  assert.equal(text.get("stars", "none"), "none");
});

test("rounds, read and written", () => {
  assert.deepEqual(readRound("Flood x4, Bruiser / Master Eraqus"), [
    [{ name: "Flood", count: 4 }, { name: "Bruiser", count: 1 }], [{ name: "Master Eraqus", count: 1 }],
  ]);
  assert.equal(writeRound(readRound("Flood x4,Bruiser then  Scrapper x2")), "Flood x4, Bruiser then Scrapper x2");
});

test("a round goes with the map and the song that it has", () => {
  const text = new Text("name: A\nround: Flood   # one\n# a note\nround map: Summit\nround: Bruiser\nround: Scrapper\nround music: Monstro\n");
  const lines = () => String(text).trim().split("\n").slice(1);
  moveRound(text, 0, 1);
  assert.deepEqual(lines(), ["round: Bruiser", "# a note", "round: Flood   # one", "round map: Summit", "round: Scrapper", "round music: Monstro"]);
  moveRound(text, 2, -1);
  assert.deepEqual(lines(), ["round: Bruiser", "# a note", "round: Scrapper", "round music: Monstro", "round: Flood   # one", "round map: Summit"]);
  setOfRound(text, 2, "round music", "night.ogg");
  setOfRound(text, 1, "round music", "");
  copyRound(text, 2);
  assert.deepEqual(lines().slice(2), ["round: Scrapper", "round: Flood   # one", "round map: Summit", "round music: night.ogg",
    "round: Flood", "round map: Summit", "round music: night.ogg"]);
  setRound(text, 2, []);
  addRound(text, "Mandrake", 0);
  assert.deepEqual(lines(), ["round: Bruiser", "round: Mandrake", "# a note", "round: Scrapper", "round: Flood", "round map: Summit",
    "round music: night.ogg"]);
  assert.deepEqual(roundsOf(text).map(round => Object.keys(round.own)), [[], [], [], ["round map", "round music"]]);
  removeRounds(text, round => Object.keys(round.own).length > 0);
  assert.deepEqual(lines(), ["round: Bruiser", "round: Mandrake", "# a note", "round: Scrapper"]);
});
