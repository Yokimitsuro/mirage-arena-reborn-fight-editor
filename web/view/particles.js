// What there is of a layer of an effect at each moment: near enough to what fightkit/effect_files.py
// makes the game do to see it. layer: as formats/effect.js gives its meaning.
const PLACES = 64;                         // As many as the game has, one after another.
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const MOST_SEEN = 400;
const GOES_IN = 0.3;                       // Seconds, when somebody stops one that was there always.
const RANDOM_TURN = 137.5;
const STRAIGHT = ["up", "down", "front"];  // The ways that all take, wherever they start.

const radians = degrees => degrees * Math.PI / 180;

// [{at, size, angle, color, seen, frame, born}]. number: the layer's. stopped: when somebody stopped it.
export function particles(layer, number, time, stopped = Infinity) {
  const { lasts, stream, many, after } = layer, found = [], [first, last] = those(layer, time, stopped);
  for (let k = first; k <= last && found.length < MOST_SEEN; k++) {
    const born = stream ? after + k / many : after, age = time - born;
    if (age < 0 || lasts !== null && age >= lasts) continue;
    found.push({ born, ...particle(layer, k, [number + 1, k + 7], age, time - stopped) });
  }
  return found;
}

function those({ lasts, stream, many, during, after }, time, stopped) {        // [the first, the last], by their order.
  if (!stream) return time < after || stopped < after ? [0, -1] : [0, many - 1];
  const until = Math.min(time, stopped, during === null ? Infinity : after + during - 1e-6);
  return [Math.max(0, Math.ceil((time - lasts - after) * many)), Math.floor((until - after) * many)];
}

// id: two numbers that no other has. since: how long ago somebody stopped it.
function particle(layer, k, id, age, since) {
  const { lasts, sheet, colors } = layer, share = lasts ? age / lasts : 0, now = ([a, b]) => a + (b - a) * share;
  const flat = layer.faces !== "camera", drawings = sheet.columns * sheet.rows;
  const start = !layer.random ? 0 : flat ? k * RANDOM_TURN : luck(...id, 4) * 360;
  return {
    at: flat ? [0, layer.height, 0] : placeOf(layer, k, id, age),
    size: now(layer.size), angle: radians(start + layer.turns * age), seen: seenOf(layer, age, since),
    frame: Math.floor(age * sheet.pace) % drawings, color: colors[0].map((part, i) => now([part, colors[1][i]]) / 255),
  };
}

function seenOf({ strength, fades: [appears, goes], lasts }, age, since) {
  let seen = strength;
  if (appears) seen *= Math.min(1, age / appears);
  if (goes && lasts !== null) seen *= Math.min(1, (lasts - age) / goes);
  if (lasts === null && since > 0) seen *= Math.max(0, 1 - since / GOES_IN);
  return seen;
}

function placeOf(layer, k, id, age) {
  const { lasts, goes, from: [near, most] } = layer, straight = STRAIGHT.includes(goes), at = [0, layer.height, 0];
  const far = ([a, b]) => a * age + (lasts ? (b - a) * age * age / (2 * lasts) : 0);
  const spread = most && !straight ? luck(...id, 3) : Math.sqrt((k % PLACES + 0.5) / PLACES);
  const away = near ? most : most * spread;
  if (most && straight) {                  // In a circle, and all go the same way.
    const turn = k % PLACES * GOLDEN;
    at[0] += away * Math.cos(turn);
    at[goes === "front" ? 1 : 2] += away * Math.sin(turn);
  }
  const gone = far(layer.speed) + (most && !straight ? away : 0);
  wayOf(layer, id).forEach((part, i) => { at[i] += part * gone; });
  at[1] += far(layer.rises);
  return at;
}

function wayOf({ goes, strays }, id) {     // x to its left, y up, z in front.
  const lean = radians(strays);
  if (goes === "flat") {
    const side = (luck(...id, 2) * 2 - 1) * lean;
    return [Math.sin(side), 0, Math.cos(side)];
  }
  const turn = luck(...id, 1) * 2 * Math.PI;
  const high = 1 - luck(...id, 2) * (1 - Math.cos(lean)), wide = Math.sqrt(Math.max(0, 1 - high * high));
  const [a, b] = [Math.cos(turn) * wide, Math.sin(turn) * wide];
  return goes === "front" ? [a, b, high] : [a, goes === "down" ? -high : high, b];
}

function luck(...given) {                  // From 0 to 1, the same each time for the same one.
  let seed = 2166136261;
  for (const part of given) {
    seed = Math.imul(seed ^ part, 16777619);
    seed ^= seed >>> 13;
  }
  seed = Math.imul(seed ^ seed >>> 15, 2246822507);
  return ((seed ^ seed >>> 13) >>> 0) / 4294967296;
}
