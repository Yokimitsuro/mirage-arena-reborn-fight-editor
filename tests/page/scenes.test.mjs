// A scene: its lines, and where its cameras go.
import assert from "node:assert/strict";
import { test } from "node:test";
import { curve, fromMap, toMap, viewAt } from "../../web/formats/scene-camera.js";
import { putIn, readScene, writeOver } from "../../web/formats/scene.js";
import { Text } from "../../web/formats/text.js";
import { near } from "./parts.mjs";

const SCENE = `scene 240
  0 camera boss 1 1 3 sees 0 1.4 0 angle 45   # From here.
 60 spawn dark_flame 0 1 0
 90 moves 2 1 3
120 camera player 0 2 -3 sees 0 1 5
 91 music
`;

test("a scene goes on in order whatever is put in it", () => {
  const put = [
    ["45 plays combo", "play"], ["0 white 20", "cue"], ["60 moves 0 1 3", "key"], ["200 camera boss 0 1 3 sees 0 1 0", "key"],
    ["90 sound 504881", "cue"], ["239 plays rush moving", "play"],
  ];
  for (const [words, kind] of put) {
    const text = new Text(SCENE), at = putIn(text, words, kind);
    assert.equal(text.lines[at].trim(), words);
    const scene = readScene(text);
    assert.deepEqual(scene.odd, [], words);
    const cues = scene.cues.filter(cue => cue.what !== "spawn" && cue.what !== "music");
    for (const rows of [scene.cameras.flatMap(camera => camera.keys), scene.plays, cues]) {
      rows.forEach((one, i) => assert.ok(!i || one.frame >= rows[i - 1].frame, `${words}: ${text}`));
    }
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
    const [low, high] = [points[i], points[i + 1]].sort((a, b) => a - b);
    assert.ok(value >= low - 1e-9 && value <= high + 1e-9, `${time}: ${value}`);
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
