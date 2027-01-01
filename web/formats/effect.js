// The text of an effect, by layers: what its words say, as fightkit/effects.py reads them.
import { number } from "./text.js";

export const USUAL = {                     // What a word is if it is not said.
  frames: "1 x 1, 15 a second", light: "glow", color: "255 255 255", strength: "100", size: "1", lasts: "1", fades: "0 0", amount: "1",
  during: "", after: "0", faces: "camera", turns: "0", height: "0", from: "0", goes: "out", speed: "0", rises: "0", stays: "no",
};
const ORDER = ["layer", "picture", ...Object.keys(USUAL)];
export const NOT_FLAT = ["from", "goes", "speed", "rises", "stays", "frames"];       // What stays in its place has none of these.
export const WAYS = { out: 180, up: 0, down: 0, front: 0, flat: 180 };               // And how much each strays by itself.
export const MOST_LAYERS = 8;
const SHORTEST = 1 / 30;                   // Seconds.

// ---- its layers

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

const isLayer = line => /^\s*layer\s*:/i.test(line);
function lastLine(text, { from, to }) {    // Without the blanks before the next one.
  while (to > from + 1 && !text.lines[to - 1].trim()) to--;
  return to;
}
const linesOf = (text, layer) => text.lines.slice(layer.from, lastLine(text, layer));

export function setWord(text, index, word, value) {
  const layer = readLayers(text)[index];
  text.set(word, value === USUAL[word] ? "" : value, ORDER.slice(0, ORDER.indexOf(word)), layer.from, lastLine(text, layer));
}
export function setName(text, index, name) {
  const { from } = readLayers(text)[index];
  if (isLayer(text.lines[from])) text.write(from, `layer: ${name.replace(/#/g, "")}`);
}
export function addLayer(text, lines) {
  text.lines.splice(text.last(), 0, "", ...lines);
}
export function removeLayer(text, index) {
  const { from, to } = readLayers(text)[index];
  text.lines.splice(from, to - from);
}
export function copyOf(text, index) {      // The lines of another one like it, without its notes.
  const lines = linesOf(text, readLayers(text)[index]).filter(line => line.trim() && !line.trim().startsWith("#"));
  return isLayer(lines[0]) ? lines : ["layer: copy", ...lines];
}
export function swapWithNext(text, index) {
  const layers = readLayers(text), first = layers[index], second = layers[index + 1];
  // The notes at the top of the text are of all of it.
  if (!isLayer(text.lines[first.from])) first.from = text.all().find(line => line.at >= first.from).at;
  const [one, other] = [linesOf(text, first), linesOf(text, second)];
  text.lines.splice(second.from, other.length, ...one);
  text.lines.splice(first.from, one.length, ...other);
}

// ---- its words, one by one, and back

export const between = (first, last) => `${number(first)} to ${number(last)}`;
export const changes = value => value.includes(" to ");

export function span(value) {              // "0.5 to 1.5"
  const [first, last = first] = value.split(/\s+to\s+/).map(Number);
  return [first || 0, last || 0];
}
export function colors(value) {            // [[r, g, b], [r, g, b]], of 255
  const [first, last = first] = value.split(/\s+to\s+/).map(one => one.split(/\s+/).map(Number));
  return [first, last].map(one => [0, 1, 2].map(k => Math.min(255, Math.max(0, one[k] || 0))));
}
export function sheet(value) {             // {columns, rows, pace}
  const [, columns = 1, rows = 1, pace = 15] = /^(\d+) ?x ?(\d+)(?:,? ([\d.]+) a second)?$/.exec(value.trim()) ?? [];
  return { columns: Math.max(1, Number(columns)), rows: Math.max(1, Number(rows)), pace: Number(pace) };
}
export function amount(value) {            // {many, stream: whether it is so many a second}
  const [, many = 1, stream] = /^([\d.]+)( a second)?$/.exec(value.trim()) ?? [];
  return { many: Number(many), stream: Boolean(stream) };
}
export function fades(value) {             // [in how long it appears, and it goes]
  const [appears, goes] = value.split(/\s+/).map(Number);
  return [appears || 0, goes || 0];
}
export function turns(value) {             // {angle: as it is written, random}
  const words = value.split(/\s+/);
  return { angle: words.find(word => word !== "random") ?? "0", random: words.includes("random") };
}
export function goes(value) {              // {way, strays}
  const [way, strays] = value.split(/\s+/);
  return { way, strays: strays === undefined ? WAYS[way] ?? 180 : Number(strays) || 0 };
}

// ---- all of a layer as numbers, to see it

export function meaning({ said }) {
  const get = word => said[word] ?? USUAL[word], one = word => Number(get(word)) || 0;
  const { many, stream } = amount(get("amount")), { angle, random } = turns(get("turns")), { way, strays } = goes(get("goes"));
  return {
    picture: said.picture ?? "", sheet: sheet(get("frames")), light: get("light"),
    colors: colors(get("color")), strength: one("strength") / 100, size: span(get("size")),
    lasts: get("lasts") === "always" ? null : one("lasts") || SHORTEST, fades: fades(get("fades")),
    many, stream, during: said.during ? one("during") : null, after: one("after"),
    faces: get("faces"), turns: Number(angle) || 0, random, height: one("height"), from: span(get("from")),
    goes: way in WAYS ? way : "out", strays, speed: span(get("speed")), rises: span(get("rises")), stays: get("stays") === "yes",
  };
}

// How long it goes on, or null if it is until somebody stops it.
export function wholeTime(layers) {
  let end = 0;
  for (const layer of layers.map(meaning)) {
    if (layer.lasts === null || layer.stream && layer.during === null) return null;
    end = Math.max(end, layer.after + (layer.stream ? layer.during : 0) + layer.lasts);
  }
  return end;
}
