// The text of a scene as its editor needs it: read, and written a line at a time.
import { number, sceneLine } from "./text.js";

export const FRAMES = 30;                  // A second.
export const LONGEST = 9000 - 15;          // A scene with cameras.
export const WITH_EFFECT = ["spawn", "end", "drop", "over", "room"];
export const CUES = ["music", "sound", "white", ...WITH_EFFECT];

const SAME_PLACE = 0.005;                  // Metres.
const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;
const LENGTHS = { sees: 3, angle: 1, tilt: 1 };      // How many numbers go after each word of a view.

// ---- read

// "x y z sees x y z angle A tilt T", over what it has if it is not said. Null if it is not one.
function readView(words, before) {
  const numbers = given => given.length > 0 && given.every(word => NUMBER.test(word));
  const place = given => given.slice(0, 3).map(Number);
  if (words.length < 3 || !numbers(words.slice(0, 3))) return null;
  const view = { ...before, from: place(words) };
  for (let i = 3; i < words.length;) {
    const count = LENGTHS[words[i]], given = words.slice(i + 1, i + 1 + count);
    if (!count || given.length < count || !numbers(given)) return null;
    view[words[i]] = count === 3 ? place(given) : Number(given[0]);
    i += count + 1;
  }
  return view;
}

// {frames, hidden: null, 0 or a frame, faces: "players" or degrees, effects, cameras, plays, cues,
//  at: {scene, hidden, faces, effects: the line of each}, odd: the lines that it does not know}
// A camera: {about, keys: [{frame, from, sees, angle, tilt, at}]}.
// Of plays: {frame, at, name, moving}. Of cues: {frame, at, what, words}.
export function readScene(text) {
  const scene = { frames: 0, hidden: null, faces: "players", effects: [], cameras: [], plays: [], cues: [], at: {}, odd: [] };
  text.lines.forEach((line, at) => {
    const said = sceneLine(line, at);
    if (!said) return;
    const [what, ...words] = said.words;
    const known = said.frame === null ? readHead(scene, what, words, at) : readMoment(scene, said.frame, what, words, at);
    if (!known) scene.odd.push(at);
  });
  return scene;
}

function readHead(scene, what, words, at) {          // Of all of the scene.
  const first = Number(words[0]) || 0;
  if (what === "scene") scene.frames = first;
  else if (what === "hidden") scene.hidden = first;
  else if (what === "faces") scene.faces = words[0] === "players" ? "players" : first;
  else if (what === "effects") scene.effects.push(...words);
  else return false;
  scene.at[what] = at;
  return true;
}

function readMoment(scene, frame, what, words, at) {
  const camera = scene.cameras[scene.cameras.length - 1];
  if (what === "camera") {
    const view = words[4] === "sees" ? readView(words.slice(1), { angle: 45, tilt: 0 }) : null;
    if (view) scene.cameras.push({ about: words[0], keys: [{ ...view, frame, at }] });
    return Boolean(view);
  }
  if (what === "moves" && camera) {
    const { sees, angle, tilt } = camera.keys[camera.keys.length - 1], view = readView(words, { sees, angle, tilt });
    if (view) camera.keys.push({ ...view, frame, at });
    return Boolean(view);
  }
  if (what === "plays" && words[0]) scene.plays.push({ frame, at, name: words[0], moving: words[1] === "moving" });
  else if (CUES.includes(what)) scene.cues.push({ frame, at, what, words });
  else return false;
  return true;
}

export const keysOf = scene => scene.cameras.flatMap(camera => camera.keys);

// ---- written

// before: the key that it goes on from, if any. about: of whom is the camera that it starts, if it does.
export function writeKey(key, before, about) {
  const place = values => values.map(number).join(" ");
  const isSame = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < SAME_PLACE);
  let text = `${key.frame} ${about ? `camera ${about}` : "moves"} ${place(key.from)}`;
  if (about || !isSame(key.sees, before.sees)) text += ` sees ${place(key.sees)}`;
  if (about || number(key.angle) !== number(before.angle)) text += ` angle ${number(key.angle)}`;
  if (number(key.tilt) !== number(before?.tilt ?? 0)) text += ` tilt ${number(key.tilt)}`;
  return text;
}
export const writePlay = one => `${one.frame} plays ${one.name}${one.moving ? " moving" : ""}`;
export const writeCue = one => [one.frame, one.what, ...one.words].join(" ");

const aligned = (words, wide = 3) => words.replace(/^\d+/, frame => frame.padStart(wide));

// It writes a line over the one that there is, with the indent and the note that it had.
export function writeOver(text, at, words) {
  const line = text.lines[at], note = /\s*#.*$/.exec(line)?.[0] ?? "", frame = /^\s*\d+/.exec(line)?.[0];
  text.lines[at] = `${frame ? aligned(words, frame.length) : /^\s*/.exec(line)[0] + words}${note}`;
}

// A new line, with what goes at its same time. kind: those that it has to be in order with. It gives where.
export function putIn(text, words, kind) {
  const scene = readScene(text), frame = parseInt(words, 10), keys = keysOf(scene);
  const own = { key: keys, play: scene.plays, cue: scene.cues }[kind];
  const after = own.filter(one => one.frame <= frame).pop()?.at ?? -1;
  const until = own.find(one => one.frame > frame)?.at ?? Infinity;
  const between = [...keys, ...scene.plays, ...scene.cues].filter(one => one.at > after && one.at < until);
  let at = after >= 0 ? after + 1 : null;
  for (const one of between.sort((a, b) => a.at - b.at)) {
    if (one.frame > frame) break;
    at = one.at + 1;
  }
  at ??= afterHead(scene);
  text.insert(at, aligned(words));
  return at;
}

// Where the first of all goes: after what says how the scene is.
const afterHead = scene => Math.max(-1, ...Object.values(scene.at)) + 1;

// What is said of all of the scene: "scene 240", "faces 90". words: null to take it away.
export function setHead(text, word, words) {
  const scene = readScene(text), at = scene.at[word];
  if (words === null) {
    if (at !== undefined) text.remove(at);
  } else if (at !== undefined) {
    writeOver(text, at, `${word}${words}`);
  } else {
    text.insert(afterHead(scene), `${word}${words}`);
  }
}
