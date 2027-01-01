// What the page works out by itself: node --test
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { isAir, readAir } from "../web/game/air.js";
import { changeAt, isChanges, readChanges } from "../web/game/change.js";
import { readModel } from "../web/game/model.js";
import { posed } from "../web/game/motion.js";
import { mistakes, outline } from "../web/lua.js";
import { curve, fromMap, putIn, readScene, toMap, viewAt, writeOver } from "../web/scene.js";
import { readRound, Text, writeRound } from "../web/text.js";
import { en } from "../web/words/en.js";
import { es } from "../web/words/es.js";
import { GROUPS, ME_WORDS } from "../web/words/moves.js";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const library = fs.readFileSync(path.join(ROOT, "fightkit/Library.lua"), "utf8");
const near = (one, other) => one.forEach((value, i) => assert.ok(Math.abs(value - other[i]) < 1e-9, `${one} / ${other}`));

function code(folder = path.join(ROOT, "web")) {
  return fs.readdirSync(folder, { withFileTypes: true }).flatMap(one => {
    const file = path.join(folder, one.name);
    return one.isDirectory() ? (one.name === "words" ? [] : code(file)) : one.name.endsWith(".js") ? [fs.readFileSync(file, "utf8")] : [];
  });
}

test("everything it says is in both languages", () => {
  const all = code().join("\n"), used = new Set([...all.matchAll(/\bt\(\s*"([^"]+)"/g)].map(found => found[1]));
  for (const [, choice] of all.matchAll(/\bt\(([^()]*\?[^()]*)/g)) for (const [, word] of choice.matchAll(/[?:]\s*"(\w+)"/g)) used.add(word);
  assert.deepEqual([...used].filter(key => !(key in en) || !(key in es)), []);
  assert.deepEqual(Object.keys(en).sort(), Object.keys(es).sort());
  const gaps = text => [...new Set(String(text).match(/\{\w+\}/g) ?? [])].sort();
  for (const key of Object.keys(en)) assert.deepEqual(gaps(es[key]), gaps(en[key]), key);
});

test("the help has what a script can ask for, and nothing else", () => {
  const there = new Set([...library.matchAll(/^function Me:([a-z]\w*)/gm)].map(found => found[1]));
  assert.deepEqual([...ME_WORDS].filter(word => !there.has(word)), []);
  assert.deepEqual([...there].filter(word => !ME_WORDS.has(word)), []);
  for (const [put] of GROUPS.flatMap(([, rows]) => rows)) assert.deepEqual(mistakes(put.replace(/…|\.\.\./g, "").trim() + "\n"), [], put);
});

test("mistakes of a script", () => {
  assert.deepEqual(mistakes(library), []);
  for (const right of ["", "return", "return 1,2;", 'x = a and not b or -c^2 .. "d"', "(f or g)(1)", "for i = 1, 3 do f(i) end", "a.b[1]:d{1,2;x=3}.e = function(...) return ... end", "--[[ a\nb ]] x = [==[ ]] ]==]"])
    assert.deepEqual(mistakes(right), [], right);
  for (const [wrong, line] of [['boss.move("a", function(me)\n me:wait(1)\n', 2], ["x = = 3", 1], ["if a then b() else c() end end", 1], ["me.wait", 1], ["f() = 3", 1], ["\nlocal a = \"abc\nx=1", 2], ["boss.phase(100, { a = 1 b = 2 })", 1], ["x = @", 1]])
    assert.equal(mistakes(wrong)[0]?.line, line, wrong);
});

test("the numbers of a script are found where they are", () => {
  const said = outline('boss.health = 2500\nboss.phase(50, { combo = 2, Mine = 1 })\nboss.move("Mine", function(me) me:wait(1) end)\n');
  assert.deepEqual(said.moves, ["Mine"]);
  assert.deepEqual(said.phases.map(phase => phase.moves.map(move => move.name)), [["combo", "Mine"]]);
  assert.ok(said.uses.some(use => use.whose === "me" && use.name === "wait" && use.line === 3));
});

test("a change leaves the rest of a text as it was", () => {
  const written = "# Mine\r\nName : One    # its name\r\n\r\nround: Flood\r\n\r\n", text = new Text(written);
  assert.equal(String(text), written);
  text.set("name", "Another one").set("stars", "3", ["name"]);
  assert.equal(String(text), "# Mine\r\nName: Another one  # its name\r\nstars: 3\r\n\r\nround: Flood\r\n\r\n");
  text.set("stars", "");
  assert.equal(text.get("stars", "none"), "none");
});

test("rounds, read and written", () => {
  assert.deepEqual(readRound("Flood x4, Bruiser / Master Eraqus"), [[{ name: "Flood", count: 4 }, { name: "Bruiser", count: 1 }], [{ name: "Master Eraqus", count: 1 }]]);
  assert.equal(writeRound(readRound("Flood x4,Bruiser then  Scrapper x2")), "Flood x4, Bruiser then Scrapper x2");
});

const SCENE = "scene 240\n  0 camera boss 1 1 3 sees 0 1.4 0 angle 45   # From here.\n 60 spawn dark_flame 0 1 0\n 90 moves 2 1 3\n120 camera player 0 2 -3 sees 0 1 5\n 91 music\n";

test("a scene goes on in order whatever is put in it", () => {
  for (const [words, kind] of [["45 plays combo", "play"], ["0 white 20", "cue"], ["60 moves 0 1 3", "key"], ["200 camera boss 0 1 3 sees 0 1 0", "key"], ["90 sound 504881", "cue"], ["239 plays rush moving", "play"]]) {
    const text = new Text(SCENE), at = putIn(text, words, kind);
    assert.equal(text.lines[at].trim(), words);
    const scene = readScene(text);
    assert.deepEqual(scene.odd, [], words);
    for (const rows of [scene.cameras.flatMap(camera => camera.keys), scene.plays, scene.cues.filter(cue => cue.what !== "spawn" && cue.what !== "music")])
      rows.reduce((before, one) => { assert.ok(one.frame >= before, `${words}: ${text}`); return one.frame; }, 0);
  }
  const text = new Text(SCENE);
  writeOver(text, 1, "0 camera boss 9 9 9 sees 0 1 0 angle 30");
  assert.equal(text.lines[1], "  0 camera boss 9 9 9 sees 0 1 0 angle 30   # From here.");
});

test("a camera goes through its places and not past them", () => {
  const times = [0, 30, 50, 90, 120], points = [0, 4, 4, -2, 7];
  times.forEach((time, i) => assert.equal(curve(times, points, time), points[i]));
  for (let time = 0; time <= 120; time++) {
    const i = Math.max(0, times.findIndex(one => one >= time) - 1), value = curve(times, points, time);
    assert.ok(value >= Math.min(points[i], points[i + 1]) - 1e-9 && value <= Math.max(points[i], points[i + 1]) + 1e-9, `${time}: ${value}`);
  }
  const [first] = readScene(new Text(SCENE)).cameras;
  near(viewAt(first, 0).from, [1, 1, 3]);
  near(viewAt(first, 90).from, [2, 1, 3]);
});

test("a place about somebody comes back as it went", () => {
  const who = [3, 1, -4, 0.7];
  near(fromMap(who, toMap(who, [1, 2, 3])), [1, 2, 3]);
  near(toMap([0, 0, 0, Math.PI / 2], [0, 0, 1]), [1, 0, 0]);       // In front of who looks at the map's x.
});

// A model with three triangles: one that says its color, one that takes it and another way of being
// drawn, and one among what lets see through.
function madeModel() {
  const bytes = new Uint8Array(0x1A0), data = new DataView(bytes.buffer), first = 0xA0;
  bytes.set([..."PMO"].map(one => one.charCodeAt(0)));
  data.setFloat32(24, 1, true);
  let at = first;
  const triangle = (attribute, color) => {
    data.setUint16(at, 3, true);
    bytes.set([0xFF, 6], at + 2);
    data.setUint32(at + 4, 3 << 28 | (color === undefined ? 0 : 1 << 24) | 2 << 7, true);      // Three whole numbers of two bytes.
    data.setUint16(at + 10, attribute, true);
    at += 12;
    if (color !== undefined) { data.setUint32(at, color, true); at += 4; }
    [[0, 0, 0], [16384, 0, 0], [0, 16384, 0]].flat().forEach((one, i) => data.setInt16(at + 2 * i, one, true));
    at += 18 + 2;
  };
  data.setUint32(16, at, true);
  triangle(0, 0x80404080);
  triangle(4);
  at += 4;
  data.setUint32(28, at, true);
  triangle(0x50);
  return bytes;
}

test("a model is drawn as the game does it", () => {
  const { parts } = readModel(madeModel()), [solid, both, glow] = parts;
  assert.equal(parts.length, 3);
  assert.deepEqual([solid, both, glow].map(one => [one.second, one.join, one.both, one.hides]), [[false, "solid", false, true], [false, "solid", true, true], [true, "glow", false, true]]);
  const color = part => [...part.corners.subarray(5, 9)];
  near(color(solid), [1, 0.5, 0.5, Math.fround(128 / 255)]);      // 128 is as the picture has it; of what hides, 255.
  near(color(both), color(solid));
  assert.deepEqual([...posed(solid, null).subarray(12, 15)], [0.5, 0, 0]);
});

// A picture of two by one dots: the first two of its sixteen colors.
function madePicture() {
  const bytes = new Uint8Array(0x10 + 0x30 + 4 + 64), data = new DataView(bytes.buffer);
  bytes.set([..."TIM2"].map(one => one.charCodeAt(0)));
  [[4, 64], [8, 4]].forEach(([at, value]) => data.setUint32(16 + at, value, true));
  [[12, 0x30], [14, 16], [20, 2], [22, 1]].forEach(([at, value]) => data.setUint16(16 + at, value, true));
  bytes.set([3, 4], 16 + 18);                // Colors of 32 bits, two dots in each byte.
  bytes[0x40] = 0x10;
  bytes.set([200, 100, 50, 255, 20, 40, 60, 255], 0x44);
  return bytes;
}
// What changes it: in two steps to half of the same one without what was seen, and back. Of the two
// ways that it has, the second.
function madeChanges() {
  const bytes = new Uint8Array(0x200), data = new DataView(bytes.buffer), way = 0x60, steps = 0xA0, colors = 0xC0;
  const write = (at, name) => bytes.set([...name].map(one => one.charCodeAt(0)), at);
  write(0, "TXA"); data.setUint16(6, 1, true);
  write(0x10, "sign"); write(0x20, "picture");
  data.setUint32(0x10 + 40, colors, true);
  data.setUint16(0x10 + 48, 2, true); data.setUint16(0x10 + 50, 1, true); data.setUint32(0x10 + 52, way, true);
  data.setInt16(way + 24 + 16, -2, true); data.setUint16(way + 24 + 18, 2, true); data.setUint32(way + 24 + 20, steps, true);
  bytes.set([0, 50, 0, 0, 60], steps); bytes.set([50, 0, 0, 0, 60], steps + 12);
  bytes.set([200, 100, 50, 0, 20, 40, 60, 255], colors);
  return bytes;
}
test("a picture of a map goes and comes as in the game", () => {
  const bytes = madeChanges();
  assert.ok(isChanges(bytes) && !isAir(bytes));
  const change = readChanges(bytes, new Map([["picture", madePicture()]])).get("picture");
  assert.deepEqual([...change.steps[0].picture.pixels], [0, 0, 0, 0, 20, 40, 60, 255]);     // What is not seen has no color.
  assert.deepEqual([0, 30, 60, 90, 120, 150, 60 * 1001].map(time => changeAt(change, time).share), [0, 0.25, 0.5, 0.25, 0, 0.25, 0.5]);
  assert.equal(readChanges(bytes, new Map()).size, 0);
});

test("the air of a map", () => {
  const bytes = new Uint8Array(0x50), data = new DataView(bytes.buffer);
  bytes.set([80, 86, 68]); bytes.set([255, 0, 51], 0x10); bytes.set([0, 0, 255], 0x28);
  data.setFloat32(0x14, 10, true); data.setFloat32(0x18, 200, true);
  assert.ok(isAir(bytes) && !isChanges(bytes));
  assert.deepEqual(readAir(bytes), { fog: [1, 0, 0.2], from: 10, to: 200, back: [0, 0, 1] });
});
