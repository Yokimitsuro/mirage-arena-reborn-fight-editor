// The text of an effect by layers, and how it looks at each moment: what fightkit's effects.py
// makes the game do, near enough to see it.
import { DRAWN } from "./game/motion.js";
import { add, axes, times } from "./view/matrix.js";
import { pictureAddress } from "./store.js";

export const USUAL = { frames: "1 x 1, 15 a second", light: "glow", color: "255 255 255", strength: "100", size: "1", lasts: "1", fades: "0 0", amount: "1",
  during: "", after: "0", faces: "camera", turns: "0", height: "0", from: "0", goes: "out", speed: "0", rises: "0", stays: "no" };
export const ORDER = ["layer", "picture", ...Object.keys(USUAL)];
export const NOT_FLAT = ["from", "goes", "speed", "rises", "stays", "frames"];    // What stays in its place has none of these.
export const WAYS = { out: 180, up: 0, down: 0, front: 0, flat: 180 };             // And how much each strays by itself.
const PLACES = 64, GOLDEN = Math.PI * (3 - Math.sqrt(5));

// [{name, from, to: its lines, said: {word: value}}]
export function readLayers(text) {
  const layers = [];
  for (const { key, value, at } of text.all()) {
    if (key === "layer" || !layers.length) {
      if (layers.length) layers[layers.length - 1].to = at;
      layers.push({ name: key === "layer" ? value : "", from: layers.length ? at : 0, to: text.lines.length, said: {} });
      if (key === "layer") continue;
    }
    layers[layers.length - 1].said[key] = value;
  }
  return layers;
}

export function span(value) {              // "0.5 to 1.5"
  const [first, last = first] = value.split(/\s+to\s+/).map(Number);
  return [first || 0, last || 0];
}
export function colors(value) {            // [[r, g, b], [r, g, b]], of 255
  const [first, last = first] = value.split(/\s+to\s+/).map(one => one.split(/\s+/).map(Number));
  return [first, last].map(one => [0, 1, 2].map(k => Math.min(255, Math.max(0, one[k] || 0))));
}
export function sheet(value) {             // {columns, rows, pace}
  const found = /^(\d+) ?x ?(\d+)(?:,? ([\d.]+) a second)?$/.exec(value.trim());
  return { columns: Math.max(1, Number(found?.[1] ?? 1)), rows: Math.max(1, Number(found?.[2] ?? 1)), pace: Number(found?.[3] ?? 15) };
}
export function amount(value) {            // {many, stream}
  const found = /^([\d.]+)( a second)?$/.exec(value.trim());
  return { many: Number(found?.[1] ?? 1), stream: Boolean(found?.[2]) };
}

// The words of a layer as numbers.
export function meaning({ said }) {
  const get = word => said[word] ?? USUAL[word], one = word => Number(get(word)) || 0, turns = get("turns").split(/\s+/), goes = get("goes").split(/\s+/);
  const { many, stream } = amount(get("amount")), fades = get("fades").split(/\s+/).map(Number);
  return { picture: said.picture ?? "", sheet: sheet(get("frames")), light: get("light"), colors: colors(get("color")), strength: one("strength") / 100, size: span(get("size")),
    lasts: get("lasts") === "always" ? null : one("lasts") || 1 / 30, fades: [fades[0] || 0, fades[1] || 0], many, stream, during: said.during ? one("during") : null, after: one("after"),
    faces: get("faces"), turns: Number(turns.find(word => word !== "random")) || 0, random: turns.includes("random"), height: one("height"), from: span(get("from")),
    goes: goes[0] in WAYS ? goes[0] : "out", strays: goes[1] === undefined ? WAYS[goes[0]] ?? 180 : Number(goes[1]) || 0, speed: span(get("speed")), rises: span(get("rises")), stays: get("stays") === "yes" };
}

// How long it goes on, or null if it is until somebody stops it.
export function whole(layers) {
  let end = 0;
  for (const layer of layers.map(meaning)) {
    if (layer.lasts === null || layer.stream && layer.during === null) return null;
    end = Math.max(end, layer.after + (layer.stream ? layer.during : 0) + layer.lasts);
  }
  return end;
}

function luck(...given) {                  // From 0 to 1, the same each time for the same one.
  let seed = 2166136261;
  for (const part of given) { seed = Math.imul(seed ^ part, 16777619); seed ^= seed >>> 13; }
  seed = Math.imul(seed ^ seed >>> 15, 2246822507);
  return ((seed ^ seed >>> 13) >>> 0) / 4294967296;
}

function wayOf({ goes, strays }, id) {     // x to its left, y up, z in front.
  const lean = strays * Math.PI / 180, turn = luck(...id, 1) * 2 * Math.PI;
  if (goes === "flat") { const side = (luck(...id, 2) * 2 - 1) * lean; return [Math.sin(side), 0, Math.cos(side)]; }
  const high = 1 - luck(...id, 2) * (1 - Math.cos(lean)), wide = Math.sqrt(Math.max(0, 1 - high * high)), [a, b] = [Math.cos(turn) * wide, Math.sin(turn) * wide];
  return goes === "front" ? [a, b, high] : [a, goes === "down" ? -high : high, b];
}

// Those that are seen at a time: [{at, size, angle, color, seen, frame, born}]. stopped: when somebody stopped it.
export function particles(layer, number, time, stopped = Infinity) {
  const { lasts, stream, many, during, after, fades } = layer, found = [];
  const last = stream ? Math.floor((Math.min(time, stopped, during === null ? Infinity : after + during - 1e-6) - after) * many) : many - 1;
  const first = stream ? Math.max(0, Math.ceil((time - lasts - after) * many)) : 0;
  if (!stream && (time < after || stopped < after)) return found;
  for (let k = first; k <= last && found.length < 400; k++) {
    const born = stream ? after + k / many : after, age = time - born, id = [number + 1, k + 7];
    if (age < 0 || lasts !== null && age >= lasts) continue;
    const share = lasts ? age / lasts : 0, between = ([a, b]) => a + (b - a) * share, far = ([a, b]) => a * age + (lasts ? (b - a) * age * age / (2 * lasts) : 0);
    let seen = layer.strength;
    if (fades[0]) seen *= Math.min(1, age / fades[0]);
    if (fades[1] && lasts !== null) seen *= Math.min(1, (lasts - age) / fades[1]);
    if (lasts === null && time > stopped) seen *= Math.max(0, 1 - (time - stopped) / 0.3);
    const flat = layer.faces !== "camera", way = flat ? [0, 0, 0] : wayOf(layer, id), at = [0, layer.height, 0];
    if (!flat) {
      const [near, most] = layer.from, away = near ? most : most * (most && layer.goes !== "up" && layer.goes !== "down" && layer.goes !== "front" ? luck(...id, 3) : Math.sqrt((k % PLACES + 0.5) / PLACES));
      if (most && ["up", "down", "front"].includes(layer.goes)) { const turn = k % PLACES * GOLDEN; at[0] += away * Math.cos(turn); at[layer.goes === "front" ? 1 : 2] += away * Math.sin(turn); }
      const gone = far(layer.speed) + (most && !["up", "down", "front"].includes(layer.goes) ? away : 0);
      way.forEach((part, i) => { at[i] += part * gone; });
      at[1] += far(layer.rises);
    }
    const start = layer.random ? flat ? k * 137.5 : luck(...id, 4) * 360 : 0, drawings = layer.sheet.columns * layer.sheet.rows;
    found.push({ at, born, size: between(layer.size), angle: (start + layer.turns * age) * Math.PI / 180, seen, frame: Math.floor(age * layer.sheet.pace) % drawings,
      color: layer.colors[0].map((part, i) => (part + (layer.colors[1][i] - part) * share) / 255) });
  }
  return found;
}

// ---- drawing it

const SIX = [[-1, 1, 0, 0], [-1, -1, 0, 1], [1, 1, 1, 0], [1, 1, 1, 0], [-1, -1, 0, 1], [1, -1, 1, 1]];

export class Effects {                     // The pictures and the triangles of a stage's effects.
  constructor(painter) {
    this.painter = painter;
    this.pictures = new Map();
    this.meshes = [];
  }
  picture(name) {
    if (!name) return null;
    let known = this.pictures.get(name);
    if (!known) {
      known = { shape: 1, made: null };
      this.pictures.set(name, known);
      pictureAddress(name).then(async address => {
        const image = new Image();
        image.src = address;
        await image.decode();
        Object.assign(known, { made: this.painter.image(image), wide: image.naturalWidth, high: image.naturalHeight });
      }).catch(() => {});
    }
    return known;
  }
  forget() { this.pictures.clear(); }

  // where(time) → {at: a place of the map, turn}: where the effect is, or was. size: how much larger.
  draw(layers, time, camera, where, { stopped, size = 1, first = 0 } = {}) {
    const { right, up } = axes(camera);
    layers.forEach((said, number) => {
      const layer = meaning(said), all = particles(layer, number, time, stopped);
      if (!all.length) return;
      const picture = this.picture(layer.picture), { columns, rows } = layer.sheet, wide = (picture?.wide ?? 1) / columns, high = (picture?.high ?? 1) / rows, most = Math.max(wide, high);
      const corners = new Float32Array(all.length * 6 * DRAWN), turned = ({ turn }, [x, y, z]) => [Math.cos(turn) * x + Math.sin(turn) * z, y, Math.cos(turn) * z - Math.sin(turn) * x];
      all.forEach((one, i) => {
        const place = where(layer.stays ? one.born : time), at = add(place.at, times(turned(place, one.at), size)), half = one.size * size / 2;
        const across = layer.faces === "camera" ? right : turned(place, [layer.faces === "up" ? -1 : 1, 0, 0]), upright = layer.faces === "camera" ? up : turned(place, layer.faces === "up" ? [0, 0, 1] : [0, 1, 0]);
        const c = Math.cos(one.angle), s = Math.sin(one.angle);
        SIX.forEach(([x, y, u, v], k) => {
          const [a, b] = turnedCorner(x * wide / most, y * high / most, c, s);
          corners.set([...add(at, add(times(across, a * half), times(upright, b * half))), (one.frame % columns + u) / columns, (Math.floor(one.frame / columns) + v) / rows, ...one.color, one.seen], (i * 6 + k) * DRAWN);
        });
      });
      const mesh = this.meshes[first + number] ??= this.painter.mesh(new Float32Array(0));
      this.painter.change(mesh, corners);
      this.painter.draw(mesh, { picture: picture?.made ?? null, join: layer.light === "glow" ? "glow" : layer.light === "shadow" ? "shadow" : "over", color: picture?.made ? undefined : [1, 1, 1, 0.25] });
    });
  }
}
function turnedCorner(x, y, c, s) {         // As a clock does.
  return [x * c + y * s, y * c - x * s];
}
