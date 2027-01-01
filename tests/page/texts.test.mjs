// The texts of a fight, and how they change.
import assert from "node:assert/strict";
import { test } from "node:test";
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
