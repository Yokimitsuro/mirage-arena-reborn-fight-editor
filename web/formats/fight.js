// The text of a fight, changed as its page asks. who: {name, code}, as core/names.js gives them.
import { readRound, writeRound } from "./text.js";

const NAMES = ["name", "name en", "name es", "name fr", "name it", "name de", "name ja"];
// The order in which its words are written.
const ORDER = [...NAMES, "map", "stars", "level", "arena level", "boss picture", "map picture", "music", "boss music",
  "effects", "walls", "scene", "round"];

export function setWord(text, key, value) {
  text.set(key, value, ORDER.slice(0, ORDER.indexOf(key) + 1));
}

// ---- its rounds

// [{at: its line, note, groups: [[{name, count}]]}]
export function roundsOf(text) {
  return text.all().filter(line => line.key === "round")
    .map(line => ({ at: line.at, note: line.note, groups: readRound(line.value) }));
}
export const everybodyIn = round => round.groups.flat();

export function setRound(text, index, groups) {
  const { at, note } = roundsOf(text)[index];
  if (groups.some(group => group.length)) text.write(at, `${text.wordOf(at)}: ${writeRound(groups)}`, note);
  else text.remove(at);
}
export function moveRound(text, index, way) {
  const rounds = roundsOf(text), one = rounds[index].at, other = rounds[index + way].at;
  [text.lines[one], text.lines[other]] = [text.lines[other], text.lines[one]];
}
export function addRound(text, value, after) {       // after: a round, or the last one.
  const rounds = roundsOf(text), last = after ?? rounds.length - 1;
  text.insert(rounds.length ? rounds[last].at + 1 : text.last(), `round: ${value}`);
}
export function removeLines(text, unwanted) {
  for (const line of text.all().filter(unwanted).reverse()) text.remove(line.at);
}

// ---- what each fighter has: "script Master Eraqus: his.lua", however the line names him

export function lineOf(text, kind, who, fighter) {
  return text.all().find(line => line.key.startsWith(`${kind} `) && fighter(line.key.slice(kind.length + 1))?.code === who.code);
}
export function setFileOf(text, kind, who, file, fighter) {
  const line = lineOf(text, kind, who, fighter);
  if (line && file) text.write(line.at, `${text.wordOf(line.at)}: ${file}`, line.note);
  else if (line) text.remove(line.at);
  else if (file) text.insert(text.last(), `${kind} ${who.said}: ${file}`);
}

// ---- its effects: "effects: ring, dark_flame"

export function effectsOf(text) {
  return text.get("effects").split(",").map(one => one.trim()).filter(Boolean);
}
export function addEffects(text, names) {
  text.set("effects", [...effectsOf(text), ...names].join(", "), ["level", "map"]);
}
