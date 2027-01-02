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

const OF_A_ROUND = ["round map", "round music"];      // The lines that go under the one of their round.

// [{at: its line, note, groups: [[{name, count}]], own: {word: its line}}]
export function roundsOf(text) {
  const rounds = [];
  for (const line of text.all()) {
    if (line.key === "round") rounds.push({ at: line.at, note: line.note, groups: readRound(line.value), own: {} });
    else if (OF_A_ROUND.includes(line.key) && rounds.length) rounds[rounds.length - 1].own[line.key] ??= line;
  }
  return rounds;
}
export const everybodyIn = round => round.groups.flat();
const linesOf = ({ at, own }) => [at, ...Object.values(own).map(line => line.at)];

export function setRound(text, index, groups) {
  const { at, note } = roundsOf(text)[index];
  if (groups.some(group => group.length)) text.write(at, `${text.wordOf(at)}: ${writeRound(groups)}`, note);
  else removeRound(text, index);
}
export function setOfRound(text, index, key, value) {
  const round = roundsOf(text)[index], line = round.own[key];
  if (line && value) text.write(line.at, `${text.wordOf(line.at)}: ${value}`, line.note);
  else if (line) text.remove(line.at);
  else if (value) text.insert(Math.max(...linesOf(round)) + 1, `${key}: ${value}`);
}
export function moveRound(text, index, way) {        // With what it has of its own.
  const rounds = roundsOf(text), [first, second] = [index, index + way].sort((a, b) => a - b).map(i => linesOf(rounds[i]));
  const [upper, lower] = [first, second].map(lines => lines.map(at => text.lines[at]));
  for (const at of [...first, ...second].sort((a, b) => b - a)) text.remove(at);
  text.lines.splice(first[0], 0, ...lower);
  text.lines.splice(second[0] - first.length + lower.length, 0, ...upper);
}
export function addRound(text, value, after) {       // after: a round, or the last one.
  const rounds = roundsOf(text), last = rounds[after ?? rounds.length - 1];
  text.insert(last ? Math.max(...linesOf(last)) + 1 : text.last(), `round: ${value}`);
}
export function copyRound(text, index) {
  const { groups, own } = roundsOf(text)[index];
  addRound(text, writeRound(groups), index);
  for (const [key, { value }] of Object.entries(own)) setOfRound(text, index + 1, key, value);
}
export function removeRound(text, index) {
  for (const at of linesOf(roundsOf(text)[index]).sort((a, b) => b - a)) text.remove(at);
}
export function removeRounds(text, unwanted) {       // unwanted(round)
  roundsOf(text).map((round, index) => [round, index]).reverse().forEach(([round, index]) => {
    if (unwanted(round)) removeRound(text, index);
  });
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
