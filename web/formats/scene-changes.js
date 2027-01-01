// The changes of a scene's text that are more than one line: a camera's place says only what is
// not as in the one before it, so changing one may write the next one again too.
import { keysOf, putIn, readScene, writeCue, writeKey, writeOver, writePlay } from "./scene.js";
import { cameraAt, fromMap, toMap, viewAt } from "./scene-camera.js";

const cameraWith = (scene, at) => scene.cameras.find(({ keys }) => keys.some(key => key.at === at));

// action(key, camera) changes the one of the line at.
export function changeKey(text, at, action) {
  const camera = cameraWith(readScene(text), at);
  if (!camera) return;
  const { keys } = camera, k = keys.findIndex(key => key.at === at), next = keys[k + 1];
  action(keys[k], camera);
  writeOver(text, at, writeKey(keys[k], keys[k - 1], k ? null : camera.about));
  if (next) writeOver(text, next.at, writeKey(next, keys[k], null));
}

// The same for an animation or a cue (kind: play or cue). It gives the line where it is after it.
export function changeMoment(text, kind, at, action) {
  const scene = readScene(text), rows = kind === "play" ? scene.plays : scene.cues, one = rows.find(row => row.at === at);
  const places = rows.map(row => row.at).sort((a, b) => a - b);
  action(one);
  writeOver(text, at, (kind === "play" ? writePlay : writeCue)(one));
  // Each kind has to be in order: their lines go, by their frames, in the places that they had.
  const inOrder = [...rows].sort((a, b) => a.frame - b.frame), lines = inOrder.map(row => text.lines[row.at]);
  places.forEach((place, i) => { text.lines[place] = lines[i]; });
  return places[inOrder.indexOf(one)];
}

export function removeKey(text, at) {
  const scene = readScene(text), { cameras } = scene, camera = cameraWith(scene, at);
  const { keys, about } = camera, k = keys.findIndex(key => key.at === at), next = keys[k + 1];
  const startAt = (key, frame, whom) => writeOver(text, key.at, writeKey({ ...key, frame }, null, whom));
  if (k && next) writeOver(text, next.at, writeKey(next, keys[k - 1], null));
  else if (!k && next) startAt(next, keys[0].frame, about);                     // The one after it is the camera now.
  else if (!k && camera === cameras[0] && cameras[1]) startAt(cameras[1].keys[0], 0, cameras[1].about);
  text.remove(at);
}

// A new camera, or a new place of the one that there is at its frame. It gives its line.
export function addCamera(text, key, about) {
  return putIn(text, writeKey(key, null, about), "key");
}
export function addPlace(text, key) {
  const { keys } = cameraAt(readScene(text), key.frame);
  const before = keys.filter(one => one.frame < key.frame).pop(), next = keys.find(one => one.frame > key.frame);
  if (next) writeOver(text, next.at, writeKey(next, key, null));
  return putIn(text, writeKey(key, before, null), "key");
}

// A new camera in the middle of a move: the one that was there ends just before it.
export function splitCamera(text, key, about) {
  const { frame } = key;
  const camera = readScene(text).cameras.find(({ keys }) => keys[0].frame < frame && keys[keys.length - 1].frame >= frame);
  const { keys } = camera, k = keys.findIndex(one => one.frame >= frame), rest = keys[k], before = keys[k - 1];
  if (rest.frame === frame) {
    writeOver(text, rest.at, writeKey(key, null, about));
    if (keys[k + 1]) writeOver(text, keys[k + 1].at, writeKey(keys[k + 1], key, null));
    return rest.at;
  }
  writeOver(text, rest.at, writeKey(rest, key, null));
  if (frame - 1 > before.frame) putIn(text, writeKey({ ...viewAt(camera, frame - 1), frame: frame - 1 }, before, null), "key");
  return addCamera(text, key, about);
}

// The same views, said from somebody else. placeOf: about → [x, y, z, turn]
export function measureFrom(text, at, about, placeOf) {
  const camera = cameraWith(readScene(text), at), from = placeOf(camera.about), to = placeOf(about);
  const moved = place => fromMap(to, toMap(from, place));
  for (const key of camera.keys) Object.assign(key, { from: moved(key.from), sees: moved(key.sees) });
  camera.keys.forEach((key, k) => writeOver(text, key.at, writeKey(key, camera.keys[k - 1], k ? null : about)));
}

// The nearest frame to one where a key can be, between its neighbours: null for the first of all,
// which does not move.
export function frameForKey(scene, at, frame) {
  const keys = keysOf(scene), i = keys.findIndex(key => key.at === at);
  if (!i) return null;
  const isStart = one => scene.cameras.some(camera => camera.keys[0] === one);
  const before = keys[i - 1], after = keys[i + 1], starts = scene.cameras.map(camera => camera.keys[0]);
  // A camera starts after the one before it has: it may cut its move short.
  const low = isStart(keys[i]) ? Math.max(before.frame, starts[starts.indexOf(keys[i]) - 1].frame + 1) : before.frame + 1;
  const high = after ? after.frame - (isStart(after) ? 0 : 1) : Infinity;
  return Math.max(low, Math.min(frame, high));
}
