// The files of the game, with some made here: none of its own is needed.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isAir, readAir } from "../../web/game/air.js";
import { changeAt, isChanges, readChanges } from "../../web/game/change.js";
import { movesOf } from "../../web/game/figure.js";
import { readModel } from "../../web/game/model.js";
import { filled } from "../../web/game/picture.js";
import { pose, posed } from "../../web/game/pose.js";
import { placed, Same } from "../../web/view/matrix.js";
import { near } from "./parts.mjs";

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
    // Each place is three whole numbers of two bytes.
    data.setUint32(at + 4, 3 << 28 | (color === undefined ? 0 : 1 << 24) | 2 << 7, true);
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
  assert.deepEqual(parts.map(one => [one.second, one.join, one.both, one.hides]), [
    [false, "solid", false, true], [false, "solid", true, true], [true, "glow", false, true],
  ]);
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
test("who comes with something else moves as himself", () => {
  const names = (...all) => all.map(name => ({ name })), cage = "arc/b14vs_000.pam", his = "arc/b10vs_000.pam";
  assert.equal(movesOf("b10vs00.pmo", names("b10vs00.pmo", cage, his)).name, his);
  assert.equal(movesOf("b81vs00.pmo", names("p11ex_014.pam", "b81vs_000.pam")).name, "b81vs_000.pam");
  assert.equal(movesOf("b10vs00.pmo", names(cage)).name, cage);
  assert.equal(movesOf("b10vs00.pmo", names("b10vs00.pmo")), undefined);
});

test("a picture has the size that the corners of a model count with", () => {
  const dots = (...all) => new Uint8ClampedArray(all.flatMap(one => [one, one, one, 255]));
  const { width, height, pixels } = filled({ width: 3, height: 3, pixels: dots(1, 2, 3, 4, 5, 6, 7, 8, 9) });
  assert.deepEqual([width, height], [4, 4]);
  assert.deepEqual(pixels, dots(1, 2, 3, 3, 4, 5, 6, 6, 7, 8, 9, 9, 7, 8, 9, 9));
  const even = { width: 2, height: 1, pixels: dots(1, 2) };
  assert.equal(filled(even), even);
});

test("a picture of a map goes and comes as in the game", () => {
  const bytes = madeChanges();
  assert.ok(isChanges(bytes) && !isAir(bytes));
  const change = readChanges(bytes, new Map([["picture", madePicture()]])).get("picture");
  assert.deepEqual([...change.steps[0].picture.pixels], [0, 0, 0, 0, 20, 40, 60, 255]);     // What is not seen has no color.
  const times = [0, 30, 60, 90, 120, 150, 60 * 1001], shares = [0, 0.25, 0.5, 0.25, 0, 0.25, 0.5];
  assert.deepEqual(times.map(time => changeAt(change, time).share), shares);
  assert.equal(readChanges(bytes, new Map()).size, 0);
});

test("the air of a map", () => {
  const bytes = new Uint8Array(0x50), data = new DataView(bytes.buffer);
  bytes.set([80, 86, 68]); bytes.set([255, 0, 51], 0x10); bytes.set([0, 0, 255], 0x28);
  data.setFloat32(0x14, 10, true); data.setFloat32(0x18, 200, true);
  assert.ok(isAir(bytes) && !isChanges(bytes));
  assert.deepEqual(readAir(bytes), { fog: [1, 0, 0.2], from: 10, to: 200, back: [0, 0, 1] });
});

test("a bone goes the short way from one frame to the next", () => {
  const model = { bones: [{ parent: -1, matrix: Same }] }, channels = Array(9).fill(null), almost = Math.PI - 0.04;
  channels[3] = { times: [0, 1], values: [almost, -almost] };            // Its turn round x.
  const motion = { frames: 2, bones: [channels] }, at = frame => [...pose(model, motion, frame).places[0]];
  at(0.5).forEach((value, k) => assert.ok(Math.abs(value - placed([0, 0, 0], [Math.PI, 0, 0], [1, 1, 1])[k]) < 0.002));
  at(1).forEach((value, k) => assert.ok(Math.abs(value - placed([0, 0, 0], [-almost, 0, 0], [1, 1, 1])[k]) < 1e-6));
});

test("a bone that grows does not make those that hang from it grow", () => {
  const at = (x, y) => Float32Array.from(Same, (value, k) => k === 12 ? x : k === 13 ? y : value);
  const model = { bones: [{ parent: -1, matrix: Same }, { parent: 0, matrix: at(0, 1) }, { parent: 1, matrix: at(0, 1) }] };
  const channels = Array(9).fill(null);
  channels[7] = { times: [0], values: [3] };                             // Its height.
  const { places } = pose(model, { frames: 1, bones: [channels, null, null] }, 0);
  assert.deepEqual(places.map(place => [place[5], place[13]]), [[3, 0], [1, 3], [1, 4]]);
});
