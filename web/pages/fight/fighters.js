// Who is in a fight, and what its text says of each.
import { fighter, mapNamed } from "../../core/names.js";
import { store } from "../../core/store.js";
import { everybodyIn, lineOf, roundsOf } from "../../formats/fight.js";

// one: {name, count}, of a round.
export const fighterOf = one => fighter(one.name);

// Each one once: {name, code, kind, said: how the text calls them}.
export function fightersIn(text) {
  const found = new Map();
  for (const one of roundsOf(text).flatMap(everybodyIn)) {
    const who = fighterOf(one);
    if (who) found.set(who.code, { ...who, said: one.name });
  }
  return [...found.values()];
}

// Who the last round starts with. A scene is for one of them.
export const startLast = text => (roundsOf(text).pop()?.groups[0] ?? []).map(fighterOf).filter(Boolean);

// The line of a kind ("script" or "scene") that is about somebody.
export const lineAbout = (text, kind, who) => lineOf(text, kind, who, fighter);

// Whether its map is the one of a boss who fights in no other.
export function inRoom(text) {
  return Object.values(store.tables.rooms).includes(mapNamed(text.get("map"))?.number);
}
