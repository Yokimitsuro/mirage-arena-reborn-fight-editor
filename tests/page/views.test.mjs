// What looks at somebody in the small pictures.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DRAWN } from "../../web/game/pose.js";
import { framed, heightOf } from "../../web/view/framing.js";
import { axes, dot, less } from "../../web/view/matrix.js";

// Somebody as tall as a door, in two parts, as the stage has them.
const PLACES = [[[-0.4, 0, -0.2], [0.4, 0, 0.2], [0, 1.2, 0]], [[-0.9, 1.4, 0], [0.9, 1.4, 0], [0, 2, 0.1]]];
const parts = PLACES.map(places => {
  const corners = new Float32Array(places.length * DRAWN);
  places.forEach((place, i) => corners.set(place, i * DRAWN));
  return { corners };
});

test("who waits inside the ground is known by the highest of them", () => {
  assert.equal(heightOf(parts), 2);
  const buried = parts.map(({ corners }) => ({ corners: corners.map((value, i) => i % DRAWN === 1 ? value - 2.5 : value) }));
  assert.equal(heightOf(buried), -0.5);
});

test("the camera has all of them, and in the middle", () => {
  const camera = framed(parts), { right, up, ahead } = axes(camera), half = Math.tan(camera.angle * Math.PI / 360);
  const ways = PLACES.flat().map(place => less(place, camera.from));
  for (const side of [right, up]) {
    const ats = ways.map(way => dot(way, side));
    assert.ok(ways.every((way, i) => Math.abs(ats[i]) < half * dot(way, ahead)));
    assert.ok(Math.abs(Math.min(...ats) + Math.max(...ats)) < 1e-6);
  }
});
