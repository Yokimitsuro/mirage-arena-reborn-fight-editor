// The text of a scene as its editor needs it, and what its cameras see at each frame.
import { number, sceneLine } from "./text.js";

export const FRAMES = 30, LONGEST = 9000 - 15;      // A second; and of a scene with cameras.
export const VALUES = 8;                 // Of a view: where it is, what it sees, the angle and the tilt.
const NAMED = ["spawn", "end", "drop", "over", "room"];
export const CUES = ["music", "sound", "white", ...NAMED];
const three = words => words.slice(0, 3).map(Number);
const allNumbers = words => words.length > 0 && words.every(word => /^-?(\d+\.?\d*|\.\d+)$/.test(word));

function view(words, before) {           // x y z sees x y z angle A tilt T; null if it is not one.
  if (words.length < 3 || !allNumbers(words.slice(0, 3))) return null;
  const made = { ...before, from: three(words) };
  for (let i = 3; i < words.length;) {
    const count = { sees: 3, angle: 1, tilt: 1 }[words[i]], given = words.slice(i + 1, i + 1 + count);
    if (!count || given.length < count || !allNumbers(given)) return null;
    made[words[i]] = count === 3 ? three(given) : Number(given[0]);
    i += count + 1;
  }
  return made;
}

// {frames, hidden: null, 0 or a frame, faces: "players" or degrees, effects, cameras, plays, cues,
//  at: {scene, hidden, faces, effects: the line of each}}
// A camera: {about, keys: [{frame, from, sees, angle, tilt, at}]}.
export function readScene(text) {
  const scene = { frames: 0, hidden: null, faces: "players", effects: [], cameras: [], plays: [], cues: [], at: {}, odd: [] };
  text.lines.forEach((line, at) => {
    const said = sceneLine(line, at);
    if (!said) return;
    const { frame, words: [what, ...words] } = said;
    const camera = scene.cameras[scene.cameras.length - 1];
    let known = true;
    if (frame === null) {
      if (what === "scene") scene.frames = Number(words[0]) || 0;
      else if (what === "hidden") scene.hidden = Number(words[0]) || 0;
      else if (what === "faces") scene.faces = words[0] === "players" ? "players" : Number(words[0]) || 0;
      else if (what === "effects") scene.effects.push(...words);
      else known = false;
      if (known) scene.at[what] = at;
    } else if (what === "camera") {
      const key = words[4] === "sees" ? view(words.slice(1), { angle: 45, tilt: 0 }) : null;
      known = Boolean(key);
      if (key) scene.cameras.push({ about: words[0], keys: [{ ...key, frame, at }] });
    } else if (what === "moves" && camera) {
      const last = camera.keys[camera.keys.length - 1], key = view(words, { sees: last.sees, angle: last.angle, tilt: last.tilt });
      known = Boolean(key);
      if (key) camera.keys.push({ ...key, frame, at });
    } else if (what === "plays" && words[0]) scene.plays.push({ frame, at, name: words[0], moving: words[1] === "moving" });
    else if (CUES.includes(what)) scene.cues.push({ frame, at, what, words });
    else known = false;
    if (!known) scene.odd.push(at);
  });
  return scene;
}

export function writeKey(key, before, about) {     // before: the one that it goes on from, if any.
  const places = values => values.map(number).join(" "), same = (a, b) => a.every((value, i) => Math.abs(value - b[i]) < 0.005);
  let text = about ? `${key.frame} camera ${about} ${places(key.from)}` : `${key.frame} moves ${places(key.from)}`;
  if (about || !same(key.sees, before.sees)) text += ` sees ${places(key.sees)}`;
  if (about || number(key.angle) !== number(before.angle)) text += ` angle ${number(key.angle)}`;
  if (number(key.tilt) !== number(before?.tilt ?? 0)) text += ` tilt ${number(key.tilt)}`;
  return text;
}
export const writePlay = one => `${one.frame} plays ${one.name}${one.moving ? " moving" : ""}`;
export const writeCue = one => [one.frame, one.what, ...one.words].join(" ");

const aligned = (words, wide = 3) => words.replace(/^\d+/, frame => frame.padStart(wide));

// It writes a line over the one that there is, with the indent and the note that it had.
export function writeOver(text, at, words) {
  const line = text.lines[at], note = /\s*#.*$/.exec(line)?.[0] ?? "", timed = /^\s*\d+/.exec(line)?.[0];
  text.lines[at] = `${timed ? aligned(words, timed.length) : /^\s*/.exec(line)[0] + words}${note}`;
}

// A new line, with what goes at its same time. kind: those that it has to be in order with. It gives where.
export function putIn(text, words, kind) {
  const scene = readScene(text), frame = parseInt(words, 10), keys = scene.cameras.flatMap(camera => camera.keys);
  const own = { key: keys, play: scene.plays, cue: scene.cues }[kind], after = own.filter(one => one.frame <= frame).pop()?.at ?? -1, until = own.find(one => one.frame > frame)?.at ?? Infinity;
  let at = after >= 0 ? after + 1 : null;
  for (const one of [...keys, ...scene.plays, ...scene.cues].filter(one => one.at > after && one.at < until).sort((a, b) => a.at - b.at)) {
    if (one.frame > frame) break;
    at = one.at + 1;
  }
  at ??= Math.max(-1, ...Object.values(scene.at)) + 1;      // The first of all: after what says how it is.
  text.insert(at, aligned(words));
  return at;
}

// Lines of a kind, in the places that they had, by their frames: each kind has to be in order.
export function inOrder(text, rows) {
  const places = rows.map(row => row.at).sort((a, b) => a - b), lines = [...rows].sort((a, b) => a.frame - b.frame).map(row => text.lines[row.at]);
  places.forEach((at, i) => { text.lines[at] = lines[i]; });
}

// ---- what is seen

const values = key => [...key.from, ...key.sees, key.angle, key.tilt];

// Between two keys, as the game goes (BossSceneFile.h, PutCurve): it neither stops at one nor goes past it.
export function curve(times, points, time) {
  const count = times.length;
  if (count < 2 || time <= times[0]) return points[0];
  if (time >= times[count - 1]) return points[count - 1];
  const pace = i => (points[i + 1] - points[i]) / (times[i + 1] - times[i]);
  const slope = i => {
    if (i === 0 || i === count - 1) return pace(i ? i - 1 : 0);
    const before = pace(i - 1), after = pace(i);
    if (before * after <= 0) return 0;
    const most = 3 * Math.min(Math.abs(before), Math.abs(after)), whole = (points[i + 1] - points[i - 1]) / (times[i + 1] - times[i - 1]);
    return Math.max(-most, Math.min(most, whole));
  };
  let i = 0;
  while (time > times[i + 1]) i++;
  const long = times[i + 1] - times[i], u = (time - times[i]) / long, v = 1 - u;     // Its handles are at a third of the way.
  const [a, d] = [points[i], points[i + 1]], b = a + slope(i) * long / 3, c = d - slope(i + 1) * long / 3;
  return v * v * v * a + 3 * v * v * u * b + 3 * v * u * u * c + u * u * u * d;
}

export function cameraAt(scene, frame) {
  return scene.cameras.filter(camera => camera.keys[0].frame <= frame).pop() ?? scene.cameras[0] ?? null;
}
export function viewAt(camera, frame) {
  const times = camera.keys.map(key => key.frame), rows = camera.keys.map(values);
  const now = Array.from({ length: VALUES }, (_, k) => curve(times, rows.map(row => row[k]), frame));
  return { from: now.slice(0, 3), sees: now.slice(3, 6), angle: now[6], tilt: now[7] };
}

// ---- places about somebody, and back. who: [x, y, z, turn]
export function toMap([px, py, pz, turn], [x, y, z]) {
  const c = Math.cos(turn), s = Math.sin(turn);
  return [px + c * x + s * z, py + y, pz - s * x + c * z];
}
export function fromMap([px, py, pz, turn], [x, y, z]) {
  const c = Math.cos(turn), s = Math.sin(turn), [dx, dy, dz] = [x - px, y - py, z - pz];
  return [c * dx - s * dz, dy, s * dx + c * dz];
}
