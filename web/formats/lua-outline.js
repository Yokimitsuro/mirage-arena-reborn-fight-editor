// What a boss's script says without programming, and where: his numbers, his phases and the words
// that it uses of FightKit's.
import { code } from "./lua.js";

const VALUES = ["health", "rest"];

// {values: {health, rest}: {value, start, end},
//  phases: [{line, start, end, from, open, moves: [{name, line, weight, start, end}], first, simple}],
//  moves: [the names of his own], uses: [{line, name, whose: me, boss or moves}]}
// simple: whether it is only names and numbers. open: where its moves start.
export function outline(text) {
  const list = new List(code(text)), found = { values: {}, phases: [], moves: [], uses: [] };
  list.all.forEach(({ line }, i) => {
    const word = list.all[i + 2];
    if (list.has(i, "me", ":") && word?.kind === "name") found.uses.push({ line, name: word.text, whose: "me" });
    if (!list.has(i, "boss", ".") && !list.has(i, "boss", ":")) return;
    const name = word?.text, isCall = list.has(i + 3, "(");
    found.uses.push({ line, name, whose: "boss" });
    if (VALUES.includes(name) && list.has(i + 3, "=") && list.number(i + 4)) {                 // boss.health = 2500
      found.values[name] = list.number(i + 4);
    } else if (name === "move" && isCall && list.string(i + 4)) {                             // boss.move("dash", …)
      found.moves.push(list.string(i + 4));
    } else if (name === "at_health" && isCall && list.string(i + 6)) {                        // boss.at_health(50, "dash")
      found.uses.push({ line, name: list.string(i + 6), whose: "moves" });
    } else if (name === "phase" && isCall && list.number(i + 4) && list.has(i + 5, ",", "{")) {
      found.phases.push(phaseAt(list, i));
    }
  });
  return found;
}

class List {                               // The words of a script, by their order.
  constructor(all) {
    this.all = all;
  }
  has(at, ...texts) {
    return texts.every((text, i) => this.all[at + i]?.text === text);
  }
  number(at) {
    const one = this.all[at];
    return one?.kind === "number" ? { value: Number(one.text), start: one.start, end: one.end } : null;
  }
  string(at) {
    const one = this.all[at];
    return one?.kind === "string" ? one.text.slice(1, -1) : null;
  }
}

// boss.phase(50, { combo = 2, throw = { weight = 1, near = 3 }, starts_with = "roar" })
function phaseAt(list, i) {
  const { all } = list, [{ line, start }] = all.slice(i), open = all[i + 6].end;
  const phase = { line, start, from: list.number(i + 4), open, moves: [], simple: true };
  let at = i + 7;
  while (all[at] && all[at].text !== "}") {
    const name = all[at];
    phase.simple = name.kind === "name" && list.has(at + 1, "=");
    if (!phase.simple) break;
    const { last, weight } = givenAt(list, at + 2);
    if (name.text === "starts_with") phase.first = list.string(at + 2);
    else phase.moves.push({ name: name.text, line: name.line, weight, start: name.start, end: all[last]?.end ?? name.end });
    at = last + 1;
    if (list.has(at, ",") || list.has(at, ";")) {
      at++;
    } else if (!list.has(at, "}")) {
      phase.simple = false;
      break;
    }
  }
  phase.end = all[at + 1]?.end ?? all[at]?.start ?? open;
  return phase;
}

// What a move is given: a number, or a table that may say its weight. last: where it ends.
function givenAt(list, at) {
  const { all } = list;
  let last = at, weight = list.number(at);
  if (!list.has(at, "{")) return { last, weight };
  for (let deep = 0; all[last]; last++) {
    if (list.has(last, "{")) deep++;
    else if (list.has(last, "}")) deep--;
    if (list.has(last, "weight") && deep === 1) weight = list.number(last + 2);
    if (!deep) break;
  }
  return { last, weight };
}
